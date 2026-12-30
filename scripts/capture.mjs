import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { args, launch, openLesson, sourceHash, hash, fingerprint, positive, scenarios, pages, isMain } from './lib.mjs';

// Executed inside Chromium; intentionally self-contained.
export function layoutCheck({ minFont = 11, budget = { title: 12, caption: 30, scene: 120, practice: 140, summary: 80 }, typeSizes = 4, textColors = 4, endpoint = false, coverage = { opening: .38, explain: .38, diagram: .38, mock: .25 } } = {}) {
  const problems = [], text = [];
  const scene = document.querySelector('[data-player="scene"]') || document.querySelector('[data-qa-boundary="scene"]');
  const visible = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > .5 && e.getBoundingClientRect().height > .5;
  // Messages carry the size of the repair, in the units the drawing is written in: without it, every fix is a guess.
  const scale = e => { const m = e instanceof SVGGraphicsElement ? e.getScreenCTM() : null; return m ? Math.hypot(m.a, m.b) : 1; };
  const units = (px, e) => scale(e) === 1 ? '' : ` (${Math.ceil(px / scale(e))} in the drawing's units)`;
  function past(e, r, b) {
    const sides = { left: b.left - r.left, right: r.right - b.right, top: b.top - r.top, bottom: r.bottom - b.bottom };
    return Object.entries(sides).filter(([, px]) => px > 1).map(([side, px]) => `${Math.ceil(px)} px${units(px, e)} past the ${side} edge`).join(', ');
  }
  const outside = (r, b) => r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1;
  // Nearest ancestor that clips its content (an inline <svg> clips to its viewport by default).
  // A region marked data-qa-scroll is readable by scrolling, so clipping stops there. An <svg data-qa-camera>
  // frames part of a larger drawing on purpose: text it leaves out is not a defect, but data-qa-focal must stay in frame.
  function clipper(e, { camera = false } = {}) {
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      if (a.hasAttribute('data-qa-scroll')) return null;
      if (a.hasAttribute('data-qa-camera')) return camera ? a : null;
      const o = getComputedStyle(a);
      if (o.overflowX !== 'visible' || o.overflowY !== 'visible') return a;
    }
    return null;
  }
  // The part of an element actually painted after every clipping ancestor.
  function painted(e) {
    let r = e.getBoundingClientRect(), box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const o = getComputedStyle(a);
      if (a.hasAttribute('data-qa-camera') || o.overflowX !== 'visible' || o.overflowY !== 'visible') {
        const c = a.getBoundingClientRect();
        box = { left: Math.max(box.left, c.left), top: Math.max(box.top, c.top), right: Math.min(box.right, c.right), bottom: Math.min(box.bottom, c.bottom) };
      }
    }
    return box;
  }
  // Rendered size: SVG text shrinks with the viewBox scale, so apply the screen transform.
  function renderedFont(e) {
    return (parseFloat(getComputedStyle(e).fontSize) || 0) * scale(e);
  }
  const elements = [...document.querySelectorAll('[data-qa-text]')].filter(visible);
  // Instrumentation must exist; an entrance at t=0 may legitimately show nothing yet.
  if (scene && ![...scene.querySelectorAll('[data-qa-text]')].some(e => e.checkVisibility())) problems.push({ code: 'NO_SCENE_TEXT_INSTRUMENTATION', detail: 'Mark essential scene labels with data-qa-text' });
  for (const e of elements) {
    const r = e.getBoundingClientRect(), name = e.dataset.qaText, scrolls = !!e.closest('[data-qa-scroll]');
    if (!scrolls && (r.left < -1 || r.right > innerWidth + 1)) problems.push({ code: 'OUTSIDE_PAGE_WIDTH', element: name, detail: past(e, r, { left: 0, right: innerWidth, top: -Infinity, bottom: Infinity }) });
    const boundary = e.closest('[data-qa-boundary]');
    if (boundary && !scrolls && outside(r, boundary.getBoundingClientRect())) problems.push({ code: 'OUTSIDE_BOUNDARY', element: name, boundary: boundary.dataset.qaBoundary, detail: past(e, r, boundary.getBoundingClientRect()) });
    const clip = clipper(e);
    if (clip && clip !== boundary && outside(r, clip.getBoundingClientRect())) problems.push({ code: 'TEXT_CLIPPED', element: name, by: clip.tagName.toLowerCase(), detail: past(e, r, clip.getBoundingClientRect()) });
    const font = renderedFont(e);
    if (e.textContent.trim() && font < minFont) problems.push({ code: 'TEXT_TOO_SMALL', element: name, px: Math.round(font * 10) / 10, min: minFont, ...(scale(e) !== 1 && font > 0 ? { detail: `needs font-size ${Math.ceil(minFont * 1.05 / scale(e))} at this scale, or a viewBox ${Math.ceil((1 - font / (minFont * 1.05)) * 100)}% smaller` } : {}) });
    const seen = painted(e);
    if (!e.dataset.qaAllowOverlap && seen.right - seen.left > .5 && seen.bottom - seen.top > .5) text.push({ e, r: seen, name });
  }
  for (let i = 0; i < text.length; i++) for (let j = i + 1; j < text.length; j++) {
    const a = text[i], b = text[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const across = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), down = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (across > 2 && down > 2) problems.push({ code: 'TEXT_OVERLAP', elements: [a.name, b.name], detail: `move one ${Math.ceil(across)} px${units(across, a.e)} sideways or ${Math.ceil(down)} px${units(down, a.e)} up or down` });
  }
  // Kit boxes (a node, a packet) must hold their labels in every language.
  for (const box of scene?.querySelectorAll('[data-qa-box]') || []) if (visible(box)) {
    const b = box.getBoundingClientRect();
    for (const label of box.parentElement.querySelectorAll(':scope > text')) {
      const r = label.getBoundingClientRect(), over = Math.round(Math.max(b.left + 4 - r.left, r.right - b.right + 4));
      if (over > 0) problems.push({ code: 'LABEL_OVERFLOW', element: label.textContent, px: over });
    }
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) problems.push({ code: 'PAGE_HORIZONTAL_OVERFLOW' });
  // On a desktop-sized viewport the learner must reach the step control without scrolling.
  // Slide navigation also lives in the header index and arrow keys, so only the step control is required.
  if (innerWidth >= 1000 && innerHeight > 480) for (const command of ['continue']) {
    const control = document.querySelector('[data-player="continue"]') || document.querySelector('[data-command="nextStep"]');
    if (control && control.getBoundingClientRect().bottom > innerHeight + 1) problems.push({ code: 'CONTROLS_BELOW_FOLD', element: command, bottom: Math.round(control.getBoundingClientRect().bottom), viewport: innerHeight });
  }
  // Visual calm (references/00-learner-experience.md §3): more text is fine; scattered type is not.
  // The scene may hold a long explanation, but it must use few type sizes, few text colors and one family.
  // Mocks are evidence with their own look and are exempt, as is anything marked data-qa-mock or data-qa-budget-exempt.
  const words = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%-]*/gu) || []).length;
  const title = document.querySelector('[data-player="title"]'), caption = document.querySelector('[data-player="caption"]');
  if (title && words(title.textContent) > budget.title) problems.push({ code: 'TITLE_TOO_LONG', words: words(title.textContent), max: budget.title });
  if (caption && words(caption.textContent) > budget.caption) problems.push({ code: 'CAPTION_TOO_LONG', words: words(caption.textContent), max: budget.caption });
  // One voice per step (references/00-learner-experience.md §3): the sentence lives in ONE place. Either the line under the
  // drawing, or the scene's own text column (data-voice="scene" hides the line). Prose in both, a title that says the
  // same thing, or a label that repeats the sentence is a defect: the learner cannot tell which to read.
  const norm = t => (t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length >= 4); // short words are glue, not content
  const shares = (a, set) => a.length >= 4 && a.filter(w => set.has(w)).length / a.length >= .8;
  if (scene) {
    const voice = caption && caption.checkVisibility() && caption.textContent.trim() ? caption : null;
    const prose = [...scene.querySelectorAll('.sc-say,.sc-sub,.sc-read,.sc-feedback')].filter(e => visible(e) && !e.closest('.mock,.mock-app,[data-qa-mock]'));
    // The player hides the line when the scene speaks, so a caption there is written for nobody.
    if (caption?.textContent.trim() && scene.querySelector('[data-voice="scene"]')) problems.push({ code: 'VOICE_HIDDEN', detail: 'the caption is hidden on this screen: move it into the scene text or remove it' });
    if (voice && prose.length) problems.push({ code: 'TEXT_COMPETES', detail: 'a sentence in the scene and one under the drawing at the same time: keep one' });
    if (voice) {
      const vw = new Set(norm(voice.textContent));
      for (const e of scene.querySelectorAll('[data-qa-text]')) if (visible(e) && !e.closest('.mock,.mock-app,[data-qa-mock]') && shares(norm(e.textContent), vw)) problems.push({ code: 'TEXT_REPEATS', element: e.dataset.qaText, detail: 'the label repeats the sentence under the drawing' });
      if (title && shares(norm(title.textContent), vw)) problems.push({ code: 'TITLE_REPEATS_VOICE', detail: 'the header says the same as the sentence under the drawing' });
    }
    // Distinct words-as-labels in the drawing (numbers and units do not count): past ~14 the eye has nowhere to land.
    const labels = new Set([...scene.querySelectorAll('svg text')].filter(e => visible(e) && !e.closest('[data-qa-mock],[aria-hidden="true"]') && /\p{L}{3}/u.test(e.textContent)).map(e => e.textContent.trim()));
    if (labels.size > (budget.labels ?? 14)) problems.push({ code: 'TOO_MANY_LABELS', count: labels.size, max: budget.labels ?? 14 });
  }
  if (scene) {
    // Count only text actually painted: hidden alternatives (wide/narrow drawings) and not-yet-entered text are skipped.
    let n = 0;
    // One family for the text of the screen and one for hand-drawn drawings (.sc-hand), besides the mono.
    const sizes = [], colors = new Set(), families = { text: new Set(), hand: new Set() };
    const walker = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || !node.textContent.trim() || parent.closest('.mock,.mock-app,[data-qa-mock],[data-qa-budget-exempt],[aria-hidden="true"]')) continue;
      if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      n += words(node.textContent);
      const style = getComputedStyle(parent), family = style.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      sizes.push(renderedFont(parent)); colors.add(parent instanceof SVGElement ? style.fill : style.color);
      if (!/mono|menlo|consolas|courier/i.test(family)) families[parent.closest('.sc-hand') ? 'hand' : 'text'].add(family);
    }
    const kind = document.querySelector('.lp')?.dataset.kind, max = budget[kind] ?? budget.scene;
    if (n > max) problems.push({ code: 'TEXT_WALL', words: n, max, kind });
    // Sizes within ~18% read as the same step of a type scale; more steps than allowed look scattered.
    const steps = [];
    for (const size of sizes.sort((a, b) => a - b)) if (!steps.length || size > steps[steps.length - 1] * 1.18) steps.push(size);
    if (steps.length > typeSizes) problems.push({ code: 'TYPE_SIZES', steps: steps.map(v => Math.round(v)), max: typeSizes });
    if (colors.size > textColors) problems.push({ code: 'TEXT_COLORS', colors: [...colors], max: textColors });
    for (const used of Object.values(families)) if (used.size > 1) problems.push({ code: 'FONT_FAMILIES', families: [...used] });
  }
  // Composition: the final state of a screen must fill the scene. Measured as the bounding box of painted leaf
  // elements (text, shapes, images; mocks as one block) over the scene area. Earlier steps may build up from little.
  const kindNow = document.querySelector('.lp')?.dataset.kind;
  if (scene && endpoint && coverage[kindNow]) {
    // A short, very wide window cannot be filled by any drawing: judge it as if it had normal proportions.
    const { width, height } = scene.getBoundingClientRect(), area = { width: Math.min(width, height * 2.2), height }; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const e of scene.querySelectorAll('*')) {
      const block = e.matches('.mock,.mock-app,[data-qa-mock]');
      if (!block && (e.closest('.mock,.mock-app,[data-qa-mock]') || (e.children.length && !(e instanceof SVGTextElement)) || e.tagName.toLowerCase() === 'svg')) continue;
      if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.width * r.height > width * height * .95) continue;
      x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom);
    }
    const wide = x1 > x0 ? (x1 - x0) / area.width : 0, tall = x1 > x0 ? (y1 - y0) / area.height : 0, min = coverage[kindNow];
    // A drawing already as wide (or as tall) as the scene cannot be enlarged, only reshaped: name the side with room.
    const side = wide < tall ? ['wider', tall] : ['taller', wide], percent = v => `${Math.round(v * 100)}%`;
    if (wide * tall < min) problems.push({ code: 'SCENE_SPARSE', filled: Math.round(wide * tall * 100) / 100, min, detail: `uses ${percent(wide)} of the width and ${percent(tall)} of the height: make the drawing ${side[0]}, to about ${percent(Math.min(1, min * 1.1 / (side[1] || 1)))}, by changing the proportions of its viewBox` });
  }
  for (const e of [...document.querySelectorAll('[data-qa-focal]')].filter(visible)) {
    const r = e.getBoundingClientRect(), boundary = e.closest('[data-qa-boundary]');
    const b = boundary?.getBoundingClientRect();
    if (b && outside(r, b)) problems.push({ code: 'FOCAL_CROPPED', element: e.dataset.qaFocal });
    const frame = clipper(e, { camera: true });
    if (frame && outside(r, frame.getBoundingClientRect())) problems.push({ code: 'FOCAL_CROPPED', element: e.dataset.qaFocal, by: 'camera' });
  }
  const uncontrolledAnimations = document.getAnimations().filter(a => a.playState === 'running').length;
  if (uncontrolledAnimations) problems.push({ code: 'UNCONTROLLED_ANIMATION', count: uncontrolledAnimations });
  // Page coordinates of the scene, so contact sheets can crop to what is being reviewed.
  const s = scene?.getBoundingClientRect();
  return { problems, markedTextCount: elements.length, scene: s ? { x: s.x + scrollX, y: s.y + scrollY, width: s.width, height: s.height } : null };
}
function selected(value, id) { return !value || value === 'all' || String(value).split(',').includes(id); }
function safe(value) { return String(value).replace(/[^a-zA-Z0-9_-]/g, '_'); }
export async function capture(options) {
  const file = resolve(options._[0] || '');
  if (!options._[0] || !options.out) throw new Error('Usage: capture.mjs lesson.html --out DIR --mode ends|keyframes|motion [--instants 6] [--lang en] [--theme dark] [--workers N] [--channel chrome]');
  const out = resolve(String(options.out));
  const mode = options.mode || 'keyframes';
  if (!['ends', 'keyframes', 'motion'].includes(mode)) throw new Error('Unknown capture mode');
  const fps = positive(options.fps || 30, 'fps');
  const limit = positive(options['max-frames'] || 6000, 'max-frames'), instants = options.instants ? positive(options.instants, 'instants') : 0;
  if (instants === 1) throw new Error('instants must be 2 or more: the first and the last are always taken');
  const minFont = positive(options['min-font'] || 11, 'min-font'), workers = positive(options.workers || pages(6), 'workers');
  try { await access(join(out, 'manifest.json')); if (!options.overwrite) throw new Error('Output already contains a manifest; choose another directory or use --overwrite'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  await mkdir(out, { recursive: true });
  const viewports = String(options.viewports || '1440x900').split(',').map(value => {
    const m = /^(\d+)x(\d+)$/.exec(value);
    if (!m) throw new Error(`Invalid viewport ${value}`);
    return { width: positive(m[1], 'width'), height: positive(m[2], 'height') };
  });
  const browser = await launch(options);
  const manifest = { format: 1, source: file, sourceHash: await sourceHash(file), mode, fps, createdAt: new Date().toISOString(), minFont, frames: [], groups: [], errors: [], externalRequests: [], dependencies: [], view: { lang: null, theme: options.theme ? String(options.theme) : 'light' } };
  const dependencies = new Set([file]);
  try {
    for (const viewport of viewports) {
      const open = () => openLesson(browser, file, viewport, { ...manifest.view, lang: options.lang });
      const first = await open(), info = await first.page.evaluate(() => window.lesson.getManifest());
      manifest.view.lang = info.lang;
      // First the list, with every frame's place in it; then several pages fill it in. The order never depends on them.
      const queue = []; let chosen = 0;
      for (const [i, slide] of info.slides.entries()) for (const [k, step] of slide.steps.entries()) {
        if (!selected(options.slides, slide.id) || !selected(options.steps, step.id)) continue;
        chosen++;
        for (const scenario of scenarios(slide, step).filter(s => selected(options.scenarios, s.id))) {
          const times = mode === 'ends' ? [step.duration] : mode === 'motion' && instants && step.duration > 0
            ? Array.from({ length: instants }, (_, j) => step.duration * j / (instants - 1))
            : mode === 'motion' && step.duration > 0
            ? Array.from({ length: Math.ceil(step.duration * fps) + 1 }, (_, j) => Math.min(j / fps, step.duration))
            : [...new Set([0, step.duration * .25, step.duration * .5, step.duration * .75, step.duration])];
          const start = manifest.frames.length;
          if (start + times.length > limit) throw new Error(`Capture exceeds ${limit} frames. Select slides/steps/scenarios or split into batches.`);
          const group = { id: `${viewport.width}x${viewport.height}--${slide.id}--${step.id}--${scenario.id}`, title: slide.title, slide: i, step: k, duration: step.duration, scenario, viewport, frames: times.map((_, f) => start + f) };
          manifest.groups.push(group); manifest.frames.push(...times.map(() => null));
          queue.push({ group, times, last: k === slide.steps.length - 1 });
        }
      }
      if (!chosen) throw new Error('No slides or steps matched the selection');
      const work = async ({ page, errors, external, files }) => {
        for (let job = queue.shift(); job; job = queue.shift()) for (const [f, time] of job.times.entries()) {
          const { group } = job, index = group.frames[f], state = { slide: group.slide, step: group.step, time, inputs: group.scenario.inputs };
          await page.evaluate(state => window.lesson.seek(state), state);
          const layout = await page.evaluate(layoutCheck, { minFont, endpoint: job.last && time === group.duration });
          const name = `${safe(group.id)}-${hash(group.id).slice(0, 8)}--${String(f).padStart(5, '0')}.png`;
          const image = await page.screenshot({ path: join(out, name), fullPage: true, caret: 'hide' });
          manifest.frames[index] = { index, groupId: group.id, state, viewport, file: name, imageHash: hash(image), layout };
        }
        for (const filePath of files) dependencies.add(filePath);
        manifest.errors.push(...errors); manifest.externalRequests.push(...external);
        await page.close();
      };
      await Promise.all([work(first), ...Array.from({ length: Math.min(workers, queue.length) - 1 }, async () => work(await open()))]);
    }
    if (!manifest.frames.length) throw new Error('No scenarios matched the selection');
    for (const path of [...dependencies].sort()) manifest.dependencies.push({ path, hash: await sourceHash(path) });
    manifest.artifactHash = fingerprint(manifest);
    manifest.problemFrames = manifest.frames.filter(f => f.layout.problems.length).length;
    manifest.errors = [...new Set(manifest.errors)];
    manifest.externalRequests = [...new Set(manifest.externalRequests)];
    await writeFile(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
    await writeFile(join(out, 'review.json'), JSON.stringify({ artifactHash: manifest.artifactHash, groups: manifest.groups.map(g => ({ id: g.id, status: 'pending', notes: '', sheets: [], sheetHashes: [] })) }, null, 2));
    console.log(JSON.stringify({ frames: manifest.frames.length, groups: manifest.groups.length, problemFrames: manifest.problemFrames, errors: manifest.errors.length, manifest: join(out, 'manifest.json') }));
    if (manifest.problemFrames || manifest.errors.length || manifest.externalRequests.length) process.exitCode = 1;
    return manifest;
  } finally { await browser.close(); }
}
if (isMain(import.meta.url)) capture(args()).catch(error => { console.error(error.message); process.exitCode = 1; });
