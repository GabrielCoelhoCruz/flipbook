/* The checker must catch known defects and stay quiet on a sound lesson. Each case breaks one thing. */
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { args, launch } from './lib.mjs';
import { check } from './check.mjs';
const asset = name => pathToFileURL(join(fileURLToPath(new URL('../templates/', import.meta.url)), name)).href;
const HAND = `LessonKit.hand.split({ say: t('line'), sub: t('queue'), visual: '<svg viewBox="0 0 270 140">' + LessonKit.hand.node({ x: 20, y: 20, title: t('long'), sub: t('queue'), glow: 1 }) + '</svg>' })`;
const SOUND = { css: '', caption: `t('line')`, label: `t('queue')`, value: '', visual: '', narrow: 'null', duration: 0, html: '', kind: '' };
const fill = (w, h) => `'<div class="sc-full"><svg viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="var(--accent-soft)"/><text x="10" y="60" font-size="24" fill="var(--ink)" data-qa-text="name">' + t('queue') + '</text></svg></div>'`;
const lesson = parts => { const { css, caption, label, value, visual, narrow, duration, html, kind } = { ...SOUND, ...parts }; return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${asset('player.css')}"><link rel="stylesheet" href="${asset('hand.css')}"><style>${css}</style></head><body><div id="lesson"></div>
<script src="${asset('motion.js')}"></script><script src="${asset('kit.js')}"></script><script src="${asset('player.js')}"></script><script>
window.lesson = LessonPlayer.create({ root: '#lesson', langs: ['pt-BR', 'es'], title: { 'pt-BR': 'Filas', es: 'Colas' }, slides: [{ id: 'one', ${kind ? `kind: '${kind}', ` : ''}kicker: { same: 'API' }, title: { 'pt-BR': 'Como a fila anda', es: 'Cómo avanza la cola' },
  text: { queue: { 'pt-BR': 'Fila', es: 'Cola' }, long: { 'pt-BR': 'Fila', es: 'Cola de los pedidos' }, line: { 'pt-BR': 'Um pedido espera.', es: 'Un pedido espera.' }, state: { 'pt-BR': 'Estado: {state}.', es: 'Situación: {state}.' } },
  steps: [{ id: 'only', duration: ${duration} }],
  render: ({ t, n, time }) => ({ html: ${html || `LessonKit.diagram(LessonKit.node({ x: 20, y: 20, title: ${label}, value: '${value}' })${visual}, { w: 270, h: 140, narrow: ${narrow} })`}, caption: ${caption} }) }] });
</script></body></html>`; };
let browser, scratch;
try {
  browser = await launch(args()); scratch = await mkdtemp(join(tmpdir(), 'lesson-check-'));
  const cases = [
    ['sound lesson', {}, null],
    // The two contrast failures the original design had, measured by hand before this tool existed.
    ['pale key hint (2.23:1)', { css: '.lp-keys{color:#a3a6ad}' }, { code: 'LOW_CONTRAST', element: 'lp-keys', ratio: [2.1, 2.4] }],
    ['amber number on white (2.13:1)', { value: '42', css: '[data-qa-text=node-value]{fill:#f59f00;font-size:14px}' }, { code: 'LOW_CONTRAST', element: 'node-value', ratio: [2, 2.3] }],
    ['dark theme only', { css: ':root[data-theme=dark] .lp-voice{color:#333}' }, { code: 'LOW_CONTRAST', element: 'caption', views: /^(?!.*light).*dark/ }],
    ['label too long in one language', { label: `t('long')` }, { code: 'LABEL_OVERFLOW', element: 'Cola de los pedidos', views: /^(?!.*pt-BR).*es/ }],
    ['word typed straight into the drawing', { visual: ` + '<text x="60" y="135" font-size="16" fill="var(--ink)" data-qa-text="raw">servidor</text>'` }, { code: 'UNTRANSLATED', element: 'servidor' }],
    ['tool output is exempt', { visual: ` + '<text x="60" y="135" font-size="16" fill="var(--ink)" data-qa-text="raw" translate="no">servidor</text>'` }, null],
    ['drawing that reads the theme', { visual: ` + '<circle cx="250" cy="125" r="4" fill="' + (document.documentElement.dataset.theme === 'dark' ? 'var(--warm)' : 'var(--good)') + '"/>'` }, { code: 'THEME_IN_MARKUP' }],
    ['word only in the phone drawing', { narrow: `{ body: '<text x="20" y="60" font-size="24" fill="var(--ink)" data-qa-text="raw">servidor</text>', w: 200, h: 100 }`, viewports: ['1440x900', '390x844'] }, { code: 'UNTRANSLATED', element: 'servidor' }],
    ['word seen only halfway through a step', { duration: 1, visual: ` + (time > .4 && time < .6 ? '<text x="60" y="135" font-size="16" fill="var(--ink)" data-qa-text="raw">servidor</text>' : '')` }, { code: 'UNTRANSLATED', element: 'servidor' }],
    ['defect that passes between two quarters of a step', { duration: 1, fps: 10, visual: ` + (time > .3 && time < .45 ? '<text x="60" y="135" font-size="1" fill="var(--ink)" data-qa-text="passing">' + t('queue') + '</text>' : '')` }, { code: 'TEXT_TOO_SMALL', element: 'passing' }],
    ['the same defect, looking at the quarters only', { duration: 1, visual: ` + (time > .3 && time < .45 ? '<text x="60" y="135" font-size="1" fill="var(--ink)" data-qa-text="passing">' + t('queue') + '</text>' : '')` }, null],
    ['word passed as a value', { caption: `t('state', { state: 'aguardando' })` }, { code: 'UNTRANSLATED', element: 'aguardando' }],
    ['translated and numeric values', { caption: `t('state', { state: t('queue') + ' ' + n(5, { style: 'unit', unit: 'minute', unitDisplay: 'long' }) })` }, null],
    ['drawing that reads the theme halfway through a step', { duration: 1, visual: ` + (time > .4 && time < .6 && document.documentElement.dataset.theme === 'dark' ? '<circle cx="250" cy="125" r="4" fill="var(--warm)"/>' : '')` }, { code: 'THEME_IN_MARKUP' }],
    ['label that only overflows in the dark theme', { css: ':root[data-theme=dark][lang=es] [data-qa-text=node]{letter-spacing:50px}' }, { code: 'LABEL_OVERFLOW', element: 'Cola', views: /^(?!.*light).*dark/ }],
    ['caption nobody sees', { visual: ` + '<g data-voice="scene"></g>'` }, { code: 'VOICE_HIDDEN' }],
    ['hand-drawn drawing beside the player font', { html: HAND, caption: `''` }, null],
    ['two fonts in the text of a screen', { html: HAND, caption: `''`, css: '.sc-sub{font-family:Georgia}' }, { code: 'FONT_FAMILIES' }],
    // A tall drawing cannot grow, only get wider: the message has to say so, or the fix is guesswork.
    ['drawing with empty sides', { kind: 'diagram', html: fill(100, 400) }, { code: 'SCENE_SPARSE', detail: /and 90% of the height: make the drawing wider, to about 46%/ }],
    ['the same drawing after that fix', { kind: 'diagram', html: fill(480, 400) }, null]
  ];
  const failures = [];
  await Promise.all(cases.map(async ([name, parts, expected], i) => {
    const file = join(scratch, `${i}.html`); await writeFile(file, lesson(parts));
    const { problems } = await check(browser, file, { viewports: parts.viewports || ['1440x900'], fps: parts.fps });
    const seen = problems.map(p => `${p.code} ${p.element} ${JSON.stringify(p.detail ?? {})} ${p.views.join(', ')}`).join('\n     ');
    const hit = expected && problems.find(p => p.code === expected.code && (!expected.element || p.element === expected.element));
    const ok = expected ? problems.length === 1 && hit && (!expected.ratio || hit.detail.ratio > expected.ratio[0] && hit.detail.ratio < expected.ratio[1]) && (!expected.views || expected.views.test(hit.views.join(', '))) && (!expected.detail || expected.detail.test(hit.detail.detail)) : !problems.length;
    if (!ok) failures.push(`FAIL ${name}\n     expected ${expected ? JSON.stringify({ ...expected, views: String(expected.views ?? '') }) : 'no problem'}\n     ${seen || 'nothing reported'}`);
  }));
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
  console.log(JSON.stringify({ ok: !failures.length, checks: cases.length - failures.length, scope: 'contrast, label overflow, untranslated words, theme in markup, hidden captions, fonts, empty scenes' }));
} catch (error) { console.error(error.stack || error.message); process.exitCode = 1; }
finally { await browser?.close(); if (scratch) await rm(scratch, { recursive: true, force: true }); }
