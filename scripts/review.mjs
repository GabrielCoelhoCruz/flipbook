/* One round of review in one command: packs the lesson, runs every automatic check, and prepares the boards to read
   by eye. The parts do not depend on each other, so they run at the same time. Each one is also a tool of its own. */
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { args, launch, openLesson } from './lib.mjs';
const options = args(), scripts = fileURLToPath(new URL('.', import.meta.url));
const browser = options.channel ? ['--channel', String(options.channel)] : [], started = Date.now();
const start = (script, ...parameters) => new Promise(done => {
  const child = spawn(process.execPath, [join(scripts, `${script}.mjs`), ...parameters, ...(['pack', 'storyboard', 'contact_sheet'].includes(script) ? [] : browser)]);
  let out = '', err = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { err += d; });
  child.on('close', code => done({ code, out, err }));
});
// A browser that runs out of memory says nothing about the lesson: that part gets a second try.
const run = async (...call) => { const first = await start(...call); return first.code && /Target crashed|has been closed|Timeout \d+ms exceeded/.test(first.err) ? start(...call) : first; };
const last = text => { try { return JSON.parse(text.trim().split('\n').pop()); } catch { return null; } };
const json = async path => { try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; } };
try {
  if (!options._[0] || !options.work) throw new Error('Usage: review.mjs WORK/source/lesson.html --work WORK [--slides id,id] [--channel chrome]');
  const work = resolve(String(options.work)), qa = join(work, 'qa'), lesson = join(work, 'out', 'lesson.html'), only = options.slides ? ['--slides', String(options.slides)] : [];
  const packed = await run('pack', resolve(options._[0]), '--out', lesson); if (packed.code) throw new Error(packed.err || packed.out);
  const chrome = await launch(options); let langs, quiz;
  try {
    const { page } = await openLesson(chrome, lesson); langs = await page.evaluate(() => window.lesson.getView().langs);
    quiz = await page.evaluate(only => window.lesson.getManifest().slides.some(s => (!only || only.split(',').includes(s.id)) && s.auditCases.some(c => /^wrong/.test(c.id))), only[1]);
  } finally { await chrome.close(); }
  const [source, second = source, ...rest] = langs, folders = ['source', 'dark', 'motion', ...rest.map(l => `phone-${l}`)];
  await mkdir(qa, { recursive: true }); // only the folders this tool writes are emptied
  await Promise.all(folders.map(f => rm(join(qa, f), { recursive: true, force: true })));
  const problems = [], boards = [];
  // A capture and its boards. A layout problem in a capture is reported by check.mjs too; a crash is reported here.
  async function shoot(folder, capture, wanted) {
    const out = join(qa, folder), shot = await run('capture', lesson, '--out', out, ...capture, ...only), manifest = await json(join(out, 'manifest.json'));
    if (!manifest) { problems.push(`${folder}: ${shot.err.trim() || shot.out.trim()}`); return null; }
    for (const [name, ...parameters] of wanted) {
      const made = await run('storyboard', join(out, 'manifest.json'), ...parameters);
      if (made.code) problems.push(`${name}: ${made.err.trim()}`); else boards.push({ name, files: last(made.out).files });
    }
    return manifest;
  }
  // First what is quick: the machine's checks, ten instants per second included, and the boards of the steps at rest.
  const [checked] = await Promise.all([
    run('check', lesson, '--fps', '10', '--out', join(qa, 'check.json'), ...only),
    shoot('source', ['--workers', '3', '--mode', 'ends', '--viewports', '1440x900,390x844'], [[`${source} light desktop`], [`${source} light phone`, '--viewport', '390x844'], ...(quiz ? [['wrong answers', '--scenario', 'wrong']] : [])]),
    shoot('dark', ['--workers', '2', '--mode', 'ends', '--lang', second, '--theme', 'dark'], [[`${second} dark desktop`]]),
    ...rest.map(lang => shoot(`phone-${lang}`, ['--workers', '2', '--mode', 'ends', '--lang', lang, '--viewports', '390x844'], [[`phone ${lang}`]]))
  ]);
  const check = last(checked.out), lines = checked.out.split('\n'), warnings = lines.filter(l => /^warning/.test(l));
  if (!check) problems.push(`check: ${checked.err.trim()}`);
  problems.unshift(...lines.filter(l => /^problem/.test(l)));
  // Then what is slow, once the layout is sound: the frames of a drawing about to change are not worth taking.
  let audit = null; const waiting = problems.length > 0;
  if (!waiting) await Promise.all([
    (async () => {
      if (!await shoot('motion', ['--mode', 'motion', '--instants', '6'], [])) return;
      const made = await run('contact_sheet', join(qa, 'motion', 'manifest.json'), '--per-step', '6', '--scenarios', 'default,right'); // the other answers have a board of their own
      if (made.code) problems.push(`motion board: ${made.err.trim()}`); else boards.push({ name: 'motion, one row per step', files: [...new Set((await json(join(qa, 'motion', 'sheets.json'))).groups.flatMap(g => g.sheets.map(s => join(qa, 'motion', s.file))))] });
    })(),
    (async () => {
      if (only.length) return; // an audit is of the whole lesson
      const done = await run('audit', lesson, '--capture', join(qa, 'source', 'manifest.json'), '--out', join(qa, 'audit.json')); audit = await json(join(qa, 'audit.json'));
      if (!audit) problems.push(`audit: ${done.err.trim()}`); else problems.push(...audit.problems.map(p => `audit ${p.name}: ${p.detail}`));
    })()
  ]);
  const seconds = Math.round((Date.now() - started) / 1000), touched = check ? [...new Set((await json(join(qa, 'check.json'))).problems.map(p => p.slide))].filter(s => s !== 'page') : [];
  await writeFile(join(qa, 'review.json'), JSON.stringify({ lesson, partial: !!only.length, langs, seconds, problems, warnings, check, audit, boards }, null, 2));
  console.log([...problems, ...warnings].join('\n'));
  console.log(`${problems.length ? `${problems.length} problems` : 'No problems found by machine'}${only.length ? ` in ${only[1]}` : ''}. ${seconds} s.\nLesson: ${lesson}\nLook at every board:`);
  for (const b of boards) console.log(`${b.name}\n${b.files.map(f => `  ${f}`).join('\n')}`);
  if (waiting) console.log('The motion board and the audit come when these problems are gone.');
  const slides = touched.length ? touched.join(',') : only[1];
  if (problems.length) console.log(`Next: fix all of it in one edit, with what you see on the boards, then run the same command with --slides ${slides || '<the screens you changed>'}`);
  else if (only.length) console.log('Next: run it once without --slides. That round is the one that counts.');
  if (problems.length) process.exitCode = 1;
} catch (error) { console.error(error.message); process.exitCode = 1; }
