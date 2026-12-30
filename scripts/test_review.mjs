/* The one-command review: same evidence as the separate tools, nothing skipped, and a defect still fails it. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm, access, cp } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { args, dependency, difference } from './lib.mjs';
const options = args(), root = fileURLToPath(new URL('..', import.meta.url)), channel = options.channel ? ['--channel', String(options.channel)] : [];
const run = (script, parameters) => new Promise(done => execFile(process.execPath, [join(root, 'scripts', script), ...parameters, ...channel], { encoding: 'utf8', timeout: 180000 }, (error, stdout, stderr) => done({ status: error ? error.code ?? 1 : 0, stdout, stderr })));
const json = async path => JSON.parse(await readFile(path, 'utf8')), scratch = await mkdtemp(join(tmpdir(), 'lesson-review-'));
let checks = 0; const check = (value, message) => { assert(value, message); checks++; };
try {
  const lesson = join(root, 'examples/object.html'), work = join(scratch, 'good'), broken = join(scratch, 'broken'), part = join(scratch, 'part');
  // The defect: a label that is not translated, on one screen.
  await cp(join(root, 'templates'), join(broken, 'source/templates'), { recursive: true });
  const text = (await readFile(lesson, 'utf8')).replaceAll('../templates/', 'templates/'), place = "text: t('tyre'), qa: 'tyre'"; assert(text.includes(place));
  await writeFile(join(broken, 'source/lesson.html'), text.replace(place, "text: 'Plain words', qa: 'tyre'"));
  const [good, bad, few, one, four] = await Promise.all([
    run('review.mjs', [lesson, '--work', work]), run('review.mjs', [join(broken, 'source/lesson.html'), '--work', broken, '--slides', 'half']), run('review.mjs', [lesson, '--work', part, '--slides', 'half']),
    run('capture.mjs', [lesson, '--out', join(scratch, 'one'), '--mode', 'ends', '--workers', '1']), run('capture.mjs', [lesson, '--out', join(scratch, 'four'), '--mode', 'ends', '--workers', '4'])
  ]);
  check(one.status === 0 && four.status === 0, one.stderr + four.stderr);
  const [a, b] = await Promise.all([json(join(scratch, 'one/manifest.json')), json(join(scratch, 'four/manifest.json'))]);
  const apart = await Promise.all(a.frames.map(async (f, i) => difference(await readFile(join(scratch, 'one', f.file)), await readFile(join(scratch, 'four', b.frames[i].file)))));
  check(a.groups.map(g => g.id).join() === b.groups.map(g => g.id).join() && a.frames.every((f, i) => f.file === b.frames[i].file) && Math.max(...apart) < .002, 'Four pages at a time give the same images in the same order as one');
  check(a.frames.length === a.groups.length && a.frames.every((f, i) => f.index === i && f.state.time === a.groups[i].duration), 'The mode "ends" keeps one image per step, at rest');

  check(good.status === 0, `A sound lesson passes\n${good.stdout}${good.stderr}`);
  const report = await json(join(work, 'qa/review.json'));
  await access(join(work, 'out/lesson.html')); checks++;
  check(report.problems.length === 0 && report.check.views === 18 && report.audit.automated === 'passed', 'It checks every language, theme and window, and audits');
  const motion = await json(join(work, 'qa/motion/manifest.json')), sheets = await json(join(work, 'qa/motion/sheets.json'));
  check(motion.groups.length === a.groups.length && a.groups.filter(g => ['default', 'right'].includes(g.scenario.id)).every(g => sheets.groups.some(s => s.id === g.id)) && sheets.groups.every(g => g.sheets.length === 1 && g.representedFrames <= 6 && g.representedFrames >= 1), 'Every step is on a motion board, in at most six pictures');
  check(new Set(sheets.groups.flatMap(g => g.sheets.map(s => s.file))).size === Math.ceil(sheets.groups.length / 5), 'Five steps share a motion board');
  check(sheets.groups.every(g => { const all = motion.groups.find(m => m.id === g.id).frames, seen = g.sheets[0].frames; return seen[0] === all[0] && seen.at(-1) === all.at(-1); }), 'A row starts at the start of its step and ends at its end');
  const boards = report.boards.flatMap(x => x.files); await Promise.all(boards.map(f => access(f))); checks++;
  check(['light desktop', 'light phone', 'wrong answers', 'dark desktop', 'phone es', 'motion'].every(name => report.boards.some(x => x.name.includes(name))), `Boards for the eyes: ${report.boards.map(x => x.name)}`);
  check(boards.every(f => good.stdout.includes(f)), 'It says which pictures to open');
  const phone = await json(join(work, 'qa/source/storyboard-default-390x844.json')), size = await dependency('sharp')(join(work, 'qa/source', phone.files[0])).metadata();
  check(phone.files.length === Math.ceil(phone.steps / 12) && size.width === 1920 && size.height > 700, 'Twelve phones share a board, larger than when four did');

  check(bad.status !== 0 && /UNTRANSLATED/.test(bad.stdout) && /Plain words/.test(bad.stdout), 'A defect fails the review and is named');
  const stopped = await json(join(broken, 'qa/review.json'));
  check(stopped.boards.some(b => b.name.includes('desktop')) && !stopped.boards.some(b => b.name.includes('motion')) && /motion board and the audit come when/.test(bad.stdout), 'With a defect the boards at rest are there, and it says that motion and audit did not run');
  check(/--slides half$/m.test(bad.stdout), 'It says which screens to review next');
  const partial = await json(join(part, 'qa/review.json'));
  check(few.status === 0 && partial.partial === true && partial.audit === null && (await json(join(part, 'qa/motion/manifest.json'))).groups.every(g => g.id.includes('--half--')), 'With --slides only those screens are reviewed, and the report says it is partial');
  check(/run it once without --slides/.test(few.stdout), 'A clean partial round asks for the whole one');
  console.log(JSON.stringify({ ok: true, checks, scope: 'one-command review' }));
} catch (error) { console.error(error.stack || error.message); process.exitCode = 1; }
finally { await rm(scratch, { recursive: true, force: true }); }
