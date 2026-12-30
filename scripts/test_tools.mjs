/* Integration/negative tests for packaging and evidence integrity. */
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, cp, rm } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { args, launch, openLesson } from './lib.mjs';
const options = args(), scripts = dirname(fileURLToPath(import.meta.url));
let scratch, browser;
const run = (script, parameters) => new Promise(done => execFile(process.execPath, [join(scripts, script), ...parameters], { encoding: 'utf8', timeout: 90000 }, (error, stdout, stderr) => done({ status: error ? error.code ?? 1 : 0, stdout, stderr })));
try {
  if (!options._[0] || !options.capture) throw new Error('Usage: test_tools.mjs PACKED_LESSON --capture CAPTURE/manifest.json [--channel chrome]');
  const lesson = resolve(options._[0]), capture = resolve(String(options.capture));
  const base = resolve(String(options.out || tmpdir())); await mkdir(base, { recursive: true });
  scratch = await mkdtemp(join(base, 'lesson-tools-'));
  const channel = options.channel ? ['--channel', String(options.channel)] : [];
  let checks = 0;
  // Packing must produce a page which opens offline, not merely remove a src string.
  await writeFile(join(scratch, 'style.css'), 'body{color:rgb(17,34,51)}');
  await writeFile(join(scratch, 'app.js'), 'document.body.dataset.executed="yes";');
  await writeFile(join(scratch, 'source.html'), '<!doctype html><link rel="stylesheet" href="style.css"><body>Local test<script src="app.js"></script></body>');
  const packed = join(scratch, 'packed.html');
  assert.equal((await run('pack.mjs', [join(scratch, 'source.html'), '--out', packed])).status, 0); checks++;
  browser = await launch(options);
  const page = await browser.newPage();
  const requests = [];
  await page.route(/^https?:\/\//, route => { requests.push(route.request().url()); return route.abort(); });
  await page.goto(new URL(`file://${packed}`).href);
  assert.equal(await page.evaluate(() => document.body.dataset.executed), 'yes');
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).color), 'rgb(17, 34, 51)');
  assert.equal(requests.length, 0); checks++;
  await page.close(); await browser.close(); browser = null;
  // Remote assets must fail clearly before an output is written.
  await writeFile(join(scratch, 'remote.html'), '<img src="https://example.invalid/not-fetched.png">');
  const rejected = await run('pack.mjs', [join(scratch, 'remote.html'), '--out', join(scratch, 'remote-packed.html')]);
  assert.notEqual(rejected.status, 0); assert(rejected.stderr.includes('External asset')); checks++;
  // An image named only in the lesson's preload list travels inside the file too.
  await writeFile(join(scratch, 'dot.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
  await writeFile(join(scratch, 'image.html'), `<!doctype html><body><div id="lesson"></div>${['motion', 'kit', 'player'].map(n => `<script src="${n}.js"></script>`).join('')}<script>window.lesson = LessonPlayer.create({ root: '#lesson', title: '1', resources: ['dot.png'], slides: [{ id: 'a', title: '1', steps: [{ id: 'b', duration: 0 }], render: () => '<img src="dot.png" alt="">' }] });</script></body>`);
  for (const n of ['motion', 'kit', 'player']) await cp(join(scripts, '../templates', `${n}.js`), join(scratch, `${n}.js`));
  await mkdir(join(scratch, 'elsewhere'));
  assert.equal((await run('pack.mjs', [join(scratch, 'image.html'), '--out', join(scratch, 'elsewhere', 'image.html')])).status, 0);
  browser = await launch(options);
  const pictured = await openLesson(browser, join(scratch, 'elsewhere', 'image.html'));
  assert.equal(await pictured.page.evaluate(() => document.querySelector('[data-player="scene"] img').naturalWidth), 1); assert.deepEqual(pictured.errors, []); checks++;
  await browser.close(); browser = null;
  // The packed file refuses the network by itself, keeps a stylesheet's media and still runs its own code.
  await writeFile(join(scratch, 'print.css'), 'body{color:rgb(1,2,3)}');
  await writeFile(join(scratch, 'home.html'), '<!doctype html><link rel="stylesheet" media="print" href="print.css"><body>x<script>addEventListener("securitypolicyviolation",e=>(window.blocked??=[]).push(e.blockedURI));new Image().src="https://example.invalid/a.png";fetch("https://example.invalid/b").catch(()=>{});document.body.dataset.executed="yes"</script></body>');
  assert.equal((await run('pack.mjs', [join(scratch, 'home.html'), '--out', join(scratch, 'home-packed.html')])).status, 0);
  browser = await launch(options);
  const sealed = await browser.newPage(); let left = 0; await sealed.route(/^https?:\/\//, route => { left++; return route.abort(); });
  await sealed.goto(pathToFileURL(join(scratch, 'home-packed.html')).href); await sealed.waitForFunction(() => window.blocked?.length === 2);
  assert.equal(left, 0, 'No request may leave the page'); assert.equal(await sealed.evaluate(() => document.body.dataset.executed), 'yes');
  assert.notEqual(await sealed.evaluate(() => getComputedStyle(document.body).color), 'rgb(1, 2, 3)', 'A print stylesheet stays for print'); checks++;
  await browser.close(); browser = null;
  const original = await readFile(lesson, 'utf8');
  // A copy of the lesson with a defect in it. If the place was renamed, say so instead of testing a sound lesson.
  const planted = (place, defect) => { assert(original.includes(place), `The example no longer contains: ${place}`); return original.replace(place, defect); };
  // Each case works on its own files, so four run at a time.
  const cases = [];
  // An intentional collision must be reported, with a nonzero exit.
  cases.push(async () => {
    const collision = planted('<body>', '<body><span data-qa-text="collision-a" style="position:absolute;left:0;top:0;width:200px;height:30px">First text</span><span data-qa-text="collision-b" style="position:absolute;left:0;top:0;width:200px;height:30px">Second text</span>');
    const collisionPath = join(scratch, 'collision.html'); await writeFile(collisionPath, collision);
    const captureOut = join(scratch, 'collision-qa');
    const failedLayout = await run('capture.mjs', [collisionPath, '--out', captureOut, '--slides', 'transfer', '--steps', 'initial', '--scenarios', 'default', ...channel]);
    assert.notEqual(failedLayout.status, 0);
    const collisionManifest = JSON.parse(await readFile(join(captureOut, 'manifest.json'), 'utf8'));
    assert(collisionManifest.frames.some(f => f.layout.problems.some(p => p.code === 'TEXT_OVERLAP'))); checks++;
  });
  // Clipped SVG text, text shrunk below reading size and an unreachable step control must fail;
  // a region marked data-qa-scroll must not be reported as page overflow.
  cases.push(async () => {
    const fixtures = '<svg width="100" height="40" viewBox="0 0 100 40"><text data-qa-text="clipped" x="60" y="20" font-size="16">cut text</text></svg>'
      + '<svg width="100" viewBox="0 0 1000 400"><text data-qa-text="tiny" x="10" y="100" font-size="20">tiny</text></svg>'
      + '<div data-qa-scroll="wide drawing" style="overflow-x:auto;width:100px"><span data-qa-text="wide" style="display:inline-block;width:2000px">wide</span></div>'
      + '<div style="height:1200px"></div>';
    const qualityPath = join(scratch, 'quality.html'); await writeFile(qualityPath, planted('<body>', `<body>${fixtures}`));
    const qualityOut = join(scratch, 'quality-qa');
    assert.notEqual((await run('capture.mjs', [qualityPath, '--out', qualityOut, '--slides', 'transfer', '--steps', 'initial', '--scenarios', 'default', ...channel])).status, 0);
    const found = JSON.parse(await readFile(join(qualityOut, 'manifest.json'), 'utf8')).frames[0].layout.problems;
    assert(found.some(p => p.code === 'TEXT_CLIPPED' && p.element === 'clipped'), 'SVG viewport clipping must be reported'); checks++;
    assert(found.some(p => p.code === 'TEXT_TOO_SMALL' && p.element === 'tiny'), 'Scaled-down SVG text must be reported'); checks++;
    // The amount in a message is the repair: 20 units render at 2 px here, so 116 give 11.6.
    assert.match(found.find(p => p.element === 'tiny').detail, /font-size 116 .* viewBox 83% smaller/); checks++;
    assert.match(found.find(p => p.code === 'TEXT_CLIPPED' && p.element === 'clipped').detail, /^\d+ px past the right edge$/); checks++;
    assert(!found.some(p => p.element === 'wide'), 'A data-qa-scroll region is not page overflow'); checks++;
    assert(found.some(p => p.code === 'CONTROLS_BELOW_FOLD'), 'A step control below the fold must be reported'); checks++;
  });
  // The text budget is enforced: a title longer than twelve words fails the capture.
  cases.push(async () => {
    const wordyPath = join(scratch, 'wordy.html');
    await writeFile(wordyPath, planted("en: 'Where does the money go?'", "en: 'A very long title that tries to explain absolutely everything all at once here'"));
    const wordyOut = join(scratch, 'wordy-qa');
    assert.notEqual((await run('capture.mjs', [wordyPath, '--out', wordyOut, '--slides', 'transfer', '--steps', 'initial', '--scenarios', 'default', ...channel])).status, 0);
    assert(JSON.parse(await readFile(join(wordyOut, 'manifest.json'), 'utf8')).frames[0].layout.problems.some(p => p.code === 'TITLE_TOO_LONG'), 'Long titles must be reported'); checks++;
  });
  // One voice per step: prose inside the scene plus the sentence under the drawing is a defect.
  cases.push(async () => {
    const twoVoicesPath = join(scratch, 'two-voices.html');
    await writeFile(twoVoicesPath, planted('return { html: K.diagram(body, { w: 940, h: 490,', 'return { html: \'<p class="sc-say">Competing text inside the scene</p>\' + K.diagram(body, { w: 940, h: 490,'));
    const twoVoicesOut = join(scratch, 'two-voices-qa');
    assert.notEqual((await run('capture.mjs', [twoVoicesPath, '--out', twoVoicesOut, '--slides', 'transfer', '--steps', 'initial', '--scenarios', 'default', ...channel])).status, 0);
    assert(JSON.parse(await readFile(join(twoVoicesOut, 'manifest.json'), 'utf8')).frames[0].layout.problems.some(p => p.code === 'TEXT_COMPETES'), 'Prose in the scene and under the drawing must be reported'); checks++;
  });
  // Visual calm is enforced: five unrelated text sizes in one scene fail the capture.
  cases.push(async () => {
    const noisyPath = join(scratch, 'noisy.html');
    const noise = [12, 20, 34, 56, 90].map((size, i) => `<text x="${i * 120}" y="30" font-size="${size}">noise</text>`).join('');
    await writeFile(noisyPath, planted('const body = account(20,', `const body = '${noise}' + account(20,`));
    const noisyOut = join(scratch, 'noisy-qa');
    assert.notEqual((await run('capture.mjs', [noisyPath, '--out', noisyOut, '--slides', 'transfer', '--steps', 'compare', '--scenarios', 'default', ...channel])).status, 0);
    assert(JSON.parse(await readFile(join(noisyOut, 'manifest.json'), 'utf8')).frames.some(f => f.layout.problems.some(p => p.code === 'TYPE_SIZES')), 'Scattered type sizes must be reported'); checks++;
  });
  // The handout is a real PDF with one page per screen plus cover, answer key and sources.
  cases.push(async () => {
    const pdfPath = join(scratch, 'handout.pdf');
    const pdf = await run('pdf.mjs', [lesson, '--out', pdfPath, '--lang', 'es', ...channel]);
    assert.equal(pdf.status, 0, pdf.stderr); assert.equal(JSON.parse(pdf.stdout).lang, 'es');
    assert((await readFile(pdfPath)).subarray(0, 5).toString() === '%PDF-', 'Handout must be a PDF'); checks++;
  });
  // A modified HTML cannot inherit a valid report from another artifact.
  cases.push(async () => {
    const changed = join(scratch, 'changed.html'); await writeFile(changed, original + '\n<!-- changed -->');
    const changedReport = join(scratch, 'changed-audit.json');
    const stale = await run('audit.mjs', [changed, '--capture', capture, '--out', changedReport, ...channel]);
    assert.notEqual(stale.status, 0);
    assert(JSON.parse(await readFile(changedReport, 'utf8')).problems.some(p => p.name === 'source-provenance')); checks++;
  });
  // A modified screenshot must also be detected.
  cases.push(async () => {
    const copied = join(scratch, 'copied-capture'); await cp(dirname(capture), copied, { recursive: true });
    const manifest = JSON.parse(await readFile(join(copied, 'manifest.json'), 'utf8'));
    await writeFile(join(copied, manifest.frames[0].file), 'invalid image');
    const imageReport = join(scratch, 'image-audit.json');
    const corrupt = await run('audit.mjs', [lesson, '--capture', join(copied, 'manifest.json'), '--out', imageReport, ...channel]);
    assert.notEqual(corrupt.status, 0);
    assert(JSON.parse(await readFile(imageReport, 'utf8')).problems.some(p => p.name === 'frame:0')); checks++;
  });
  // An approval belongs to one language, one theme and the exact sheets it was given on.
  cases.push(async () => {
    const shoot = async (name, ...more) => { const out = join(scratch, name); const r = await run('capture.mjs', [lesson, '--out', out, '--slides', 'prediction', ...more, ...channel]); assert.equal(r.status, 0, r.stderr + r.stdout); return join(out, 'manifest.json'); };
    const json = async path => JSON.parse(await readFile(path, 'utf8'));
    const [source, other, onlyRight] = await Promise.all([shoot('view-source'), shoot('view-other', '--lang', 'pt-BR', '--theme', 'dark'), shoot('one-answer', '--scenarios', 'right')]);
    assert.deepEqual((await json(other)).view, { lang: 'pt-BR', theme: 'dark' });
    assert.notEqual((await json(source)).artifactHash, (await json(other)).artifactHash);
    assert.notEqual((await json(source)).artifactHash, (await json(onlyRight)).artifactHash, 'Other images, other evidence'); checks++;
    const wrong = await run('storyboard.mjs', [source, '--scenario', 'wrong']);
    assert.equal(JSON.parse(wrong.stdout).steps, 2, 'The board of wrong answers shows every one of them'); checks++;
    const review = join(dirname(source), 'review.json'), sheets = async (...more) => assert.equal((await run('contact_sheet.mjs', [source, ...more])).status, 0);
    await sheets();
    const approved = await json(review); for (const g of approved.groups) Object.assign(g, { status: 'pass', notes: 'seen' }); await writeFile(review, JSON.stringify(approved));
    await sheets(); assert((await json(review)).groups.every(g => g.status === 'pass'), 'The same sheets keep their approval');
    await sheets('--stride', '2'); assert((await json(review)).groups.some(g => g.status === 'pending'), 'New sheets need a new look'); checks++;
    // A quiz is only covered when every answer was captured.
    const partial = join(scratch, 'partial.json');
    assert.notEqual((await run('audit.mjs', [lesson, '--capture', onlyRight, '--out', partial, ...channel])).status, 0);
    assert.match((await json(partial)).problems.find(p => p.name === 'scene-coverage').detail, /prediction\/answer\/wrong-2/); checks++;
  });
  await Promise.all(Array.from({ length: 4 }, async () => { for (let next = cases.shift(); next; next = cases.shift()) await next(); }));
  console.log(JSON.stringify({ ok: true, checks, verified: ['offline packaging', 'no network from the packed file', 'language and theme in the evidence', 'approval bound to sheets', 'every answer covered', 'remote asset rejection', 'layout failure', 'svg clipping', 'minimum text size', 'scroll region exemption', 'controls below fold', 'text budget', 'type scale', 'pdf handout', 'stale HTML rejection', 'modified frame rejection'] }));
} catch (error) { console.error(error.stack || error.message); process.exitCode = 1; }
finally { await browser?.close(); if (scratch) await rm(scratch, { recursive: true, force: true }); }
