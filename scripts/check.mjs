/* Every language × theme × window of a lesson, without saving images: layout, contrast, words that escaped
   translation and drawings that depend on the theme. Run it before capture.mjs, which is for the eyes.
   Contrast is measured, not guessed: the page is photographed with its text made transparent, and the real
   text colour is compared with the pixels that were behind each piece of text. */
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { args, launch, openLesson, dependency, positive, scenarios, pages, isMain } from './lib.mjs';
import { layoutCheck } from './capture.mjs';

const HIDE_TEXT = '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important} svg text,svg tspan{fill:transparent!important;stroke:transparent!important}';

// Runs in the page: every visible piece of text with its colour, opacity, size and boxes in page coordinates.
function textRuns() {
  const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), cache = new Map();
  const rgba = color => {
    if (!cache.has(color)) { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); cache.set(color, [...context.getImageData(0, 0, 1, 1).data]); }
    return cache.get(color);
  };
  const runs = [], walker = document.createTreeWalker(document.querySelector('.lp'), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const e = node.parentElement, text = node.textContent.trim();
    // A disabled button is exempt, except Continue: disabled, it tells the learner what is missing.
    if (!/[\p{L}\p{N}]/u.test(text) || e.closest('[aria-hidden="true"],[role="status"],button:disabled:not([data-player="continue"])')) continue;
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(e), svg = e instanceof SVGElement, matrix = svg ? e.getScreenCTM() : null;
    let opacity = 1, clip = { left: 0, top: -Infinity, right: innerWidth, bottom: Infinity };
    for (let a = e; a; a = a.parentElement) {
      const s = getComputedStyle(a); opacity *= Number(s.opacity);
      if (a !== e && a !== document.body && a !== document.documentElement && (s.overflowX !== 'visible' || s.overflowY !== 'visible')) {
        const r = a.getBoundingClientRect(); clip = { left: Math.max(clip.left, r.left), top: Math.max(clip.top, r.top), right: Math.min(clip.right, r.right), bottom: Math.min(clip.bottom, r.bottom) };
      }
    }
    const range = document.createRange(); range.selectNodeContents(node);
    const boxes = [...range.getClientRects()].map(r => ({ x: Math.max(r.left, clip.left), y: Math.max(r.top, clip.top), right: Math.min(r.right, clip.right), bottom: Math.min(r.bottom, clip.bottom) }))
      .filter(r => r.right - r.x > 1 && r.bottom - r.y > 1).map(r => ({ x: r.x + scrollX, y: r.y + scrollY, right: r.right + scrollX, bottom: r.bottom + scrollY }));
    if (!boxes.length) continue;
    const size = parseFloat(style.fontSize) * (matrix ? Math.hypot(matrix.a, matrix.b) : 1), weight = Number(style.fontWeight);
    const [r, g, b, alpha] = rgba(svg ? style.fill : style.color);
    runs.push({ name: e.closest('[data-qa-text]')?.dataset.qaText || e.closest('[data-player]')?.dataset.player || e.className || e.tagName.toLowerCase(), text: text.slice(0, 40), color: [r, g, b], alpha: alpha / 255 * opacity, dim: opacity < .99, min: size >= 24 || size >= 18.66 && weight >= 700 ? 3 : 4.5, boxes });
  }
  return runs;
}
const LINEAR = Array.from({ length: 256 }, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const luminance = (r, g, b) => .2126 * LINEAR[Math.round(r)] + .7152 * LINEAR[Math.round(g)] + .0722 * LINEAR[Math.round(b)];
// The 10th percentile over the text's box: a thin line crossing it does not count, a second background does.
export function contrast(run, { data, info }) {
  const ratios = [];
  for (const box of run.boxes) for (let y = Math.max(0, Math.floor(box.y)); y < Math.min(info.height, box.bottom); y++) for (let x = Math.max(0, Math.floor(box.x)); x < Math.min(info.width, box.right); x += 2) {
    const p = (y * info.width + x) * info.channels, back = [data[p], data[p + 1], data[p + 2]];
    const front = run.color.map((c, i) => c * run.alpha + back[i] * (1 - run.alpha)), a = luminance(...front), b = luminance(...back);
    ratios.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05));
  }
  return ratios.sort((a, b) => a - b)[Math.floor(ratios.length * .1)] ?? Infinity;
}
// Runs in the page while every translated text is wrapped in ⟦ ⟧: words outside the marks never went through t().
// Names that must not change belong in { same: … }; the output of a tool goes in translate="no".
function untranslated() {
  const found = [], word = /\p{L}{2,}/u, lesson = document.querySelector('.lp');
  let depth = 0;
  (function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      let outside = '';
      for (const c of node.textContent) { if (c === '⟦') depth++; else if (c === '⟧') depth = Math.max(0, depth - 1); else if (!depth) outside += c; else outside += ' '; }
      if (word.test(outside)) found.push(outside.trim().replace(/\s+/g, ' ').slice(0, 60));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('[translate="no"],[data-lang],script,style') || !node.checkVisibility()) return;
    if (node.localName === 'text') depth = 0;
    const name = node.getAttribute('aria-label');
    if (name && word.test(name) && !name.includes('⟦')) found.push(`aria-label: ${name.slice(0, 60)}`);
    node.childNodes.forEach(walk);
  })(lesson);
  return found;
}

export async function check(browser, file, { langs, themes = ['light', 'dark'], viewports = ['1440x900', '1366x625', '390x844'], slides, minFont = 11, fps = 0 } = {}) {
  const sharp = dependency('sharp'), problems = new Map(), warnings = new Map(), markup = new Map();
  let states = 0, measured = 0;
  // One entry per defect of a screen, however many states and views show it. The worst contrast is the one kept.
  const add = (list, where, view, code, element, detail) => {
    const slide = where.split('/')[0], key = [slide, code, element].join('|');
    if (!list.has(key)) list.set(key, { slide, code, element, detail, states: new Set(), views: new Set() });
    const entry = list.get(key); entry.states.add(where); entry.views.add(view);
    if (detail?.ratio < entry.detail.ratio) entry.detail = detail;
  };
  const entries = list => [...list.values()].map(e => ({ ...e, states: [...e.states], views: [...e.views].sort() }));
  const probe = await openLesson(browser, file), all = await probe.page.evaluate(() => window.lesson.getView().langs);
  await probe.page.close();
  const jobs = [];
  for (const viewport of viewports) for (const lang of langs || all) for (const theme of themes) jobs.push({ viewport, lang, theme });
  // The way between the quarters of a step, in one view: things cross while they move. Shared out among a few pages.
  if (fps) for (const part of [0, 1, 2]) jobs.push({ viewport: viewports[0], lang: (langs || all)[0], theme: themes[0], part });
  async function moving({ viewport, lang, theme, part }) {
    const [width, height] = viewport.split('x').map(Number), { page } = await openLesson(browser, file, { width, height }, { lang, theme });
    for (const [i, slide] of (await page.evaluate(() => window.lesson.getManifest())).slides.entries()) if (i % 3 === part && (!slides || slides.includes(slide.id))) {
      for (const [k, step] of slide.steps.entries()) for (const scenario of scenarios(slide, step)) for (let f = 1; f / fps < step.duration; f++) {
        const time = f / fps; await page.evaluate(state => window.lesson.seek(state), { slide: i, step: k, time, inputs: scenario.inputs });
        const { problems: layout } = await page.evaluate(layoutCheck, { minFont });
        for (const { code, element, elements, ...detail } of layout) add(problems, `${slide.id}/${step.id}/${scenario.id}`, `${lang} ${theme} ${viewport}`, code, element ?? elements?.join(' + ') ?? '', { ...detail, at: `${time.toFixed(1)} s` });
        states++;
      }
    }
    await page.close();
  }
  async function run({ viewport, lang, theme }) {
    const [width, height] = viewport.split('x').map(Number), view = `${lang} ${theme} ${viewport}`;
    const { page, errors, external } = await openLesson(browser, file, { width, height }, { lang, theme });
    const info = await page.evaluate(() => window.lesson.getManifest());
    for (const [i, slide] of info.slides.entries()) {
      if (slides && !slides.includes(slide.id)) continue;
      for (const [k, step] of slide.steps.entries()) for (const scenario of scenarios(slide, step)) {
        const where = `${slide.id}/${step.id}/${scenario.id}`, end = { slide: i, step: k, time: step.duration, inputs: scenario.inputs };
        for (const time of new Set([0, .25, .5, .75, 1].map(p => p * step.duration))) {
          const drawn = await page.evaluate(state => { window.lesson.seek(state); return document.querySelector('[data-player="scene"]').innerHTML; }, { ...end, time });
          const id = `${viewport}|${lang}|${where}|${time}`;
          if (markup.has(id) && markup.get(id) !== drawn) add(problems, where, view, 'THEME_IN_MARKUP', '', { detail: 'The drawing changes with the theme: use CSS tokens instead of reading the theme' });
          markup.set(id, drawn);
          const { problems: layout } = await page.evaluate(layoutCheck, { minFont, endpoint: k === slide.steps.length - 1 && time === step.duration });
          for (const { code, element, elements, ...detail } of layout) add(problems, where, view, code, element ?? elements?.join(' + ') ?? '', detail);
          // The words are the same in every theme. The window matters: a phone may show another drawing.
          if (all.length > 1 && theme === themes[0]) {
            await page.evaluate(lang => window.lesson.setLang(lang, { mark: true }), lang);
            for (const text of await page.evaluate(untranslated)) add(problems, where, view, 'UNTRANSLATED', text, { detail: 'Read it with t(), or declare it { same: … }' });
            await page.evaluate(lang => window.lesson.setLang(lang), lang);
          }
          states++;
        }
        // Contrast is measured at rest: text that is still fading in is pale on purpose.
        const runs = await page.evaluate(textRuns);
        const image = await sharp(await page.screenshot({ fullPage: true, caret: 'hide', style: HIDE_TEXT })).raw().toBuffer({ resolveWithObject: true });
        for (const r of runs) {
          const ratio = contrast(r, image); measured++;
          if (ratio < r.min) add(r.dim ? warnings : problems, where, view, r.dim ? 'LOW_CONTRAST_DIMMED' : 'LOW_CONTRAST', r.name, { text: r.text, ratio: Math.round(ratio * 100) / 100, min: r.min });
        }
      }
    }
    for (const message of new Set(errors)) add(problems, 'page', view, 'PAGE_ERROR', message);
    for (const url of new Set(external)) add(problems, 'page', view, 'EXTERNAL_REQUEST', url);
    await page.close();
  }
  // Views are independent. A few at a time keeps the machine usable.
  const queue = [...jobs];
  await Promise.all(Array.from({ length: Math.min(pages(8), jobs.length) }, async () => { for (let job = queue.shift(); job; job = queue.shift()) await (job.part === undefined ? run : moving)(job); }));
  return { views: jobs.filter(j => j.part === undefined).length, states, texts: measured, problems: entries(problems), warnings: entries(warnings) };
}
if (isMain(import.meta.url)) {
  const o = args(), list = value => value && value !== true ? String(value).split(',') : undefined;
  let browser;
  try {
    if (!o._[0]) throw new Error('Usage: check.mjs lesson.html [--langs pt-BR,en] [--themes light,dark] [--viewports 1440x900,1366x625,390x844] [--slides id,id] [--fps 10] [--out report.json] [--channel chrome]');
    for (const viewport of list(o.viewports) || []) if (!/^\d+x\d+$/.test(viewport)) throw new Error(`Invalid viewport ${viewport}`);
    browser = await launch(o);
    const report = await check(browser, resolve(o._[0]), { langs: list(o.langs), themes: list(o.themes), viewports: list(o.viewports), slides: list(o.slides), fps: o.fps ? positive(o.fps, 'fps') : 0, minFont: positive(o['min-font'] || 11, 'min-font') });
    const brief = items => items.length > 2 ? `${items.slice(0, 2).join(', ')} +${items.length - 2}` : items.join(', ');
    for (const [kind, list] of [['problem', report.problems], ['warning', report.warnings]]) for (const p of list) console.log(`${kind} ${p.code} ${p.slide}${p.element ? ` "${p.element}"` : ''} ${JSON.stringify(p.detail ?? {})} · ${brief(p.states)} · ${brief(p.views)}`);
    if (o.out) { await mkdir(dirname(resolve(String(o.out))), { recursive: true }); await writeFile(resolve(String(o.out)), JSON.stringify(report, null, 2)); }
    console.log(JSON.stringify({ ok: !report.problems.length, views: report.views, states: report.states, texts: report.texts, problems: report.problems.length, warnings: report.warnings.length }));
    if (report.problems.length) process.exitCode = 1;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
  finally { await browser?.close(); }
}
