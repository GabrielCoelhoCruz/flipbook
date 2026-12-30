/* Viewer tests: theme, language, short windows, screen-reader voice and authoring errors.
   They run on a small trilingual fixture and on the included examples, in a real browser. */
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { args, launch, openLesson } from './lib.mjs';

const options = args(), root = fileURLToPath(new URL('..', import.meta.url));
const asset = name => pathToFileURL(join(root, 'templates', name)).href;
const FIXTURE = `{
  root: '#lesson', langs: ['pt-BR', 'en', 'es'],
  title: { 'pt-BR': 'Contas', en: 'Accounts', es: 'Cuentas' },
  slides: [{
    id: 'move', kind: 'diagram', kicker: { same: 'DNS' },
    title: { 'pt-BR': 'O dinheiro muda de lugar', en: 'Money changes place', es: 'El dinero cambia de lugar' },
    text: {
      account: { 'pt-BR': 'Conta', en: 'Account', es: 'Cuenta' },
      sent: { 'pt-BR': 'Foram enviados {amount}.', en: '{amount} were sent.', es: 'Se enviaron {amount}.' }
    },
    initialInputs: { amount: 1234.5 },
    controls: [{ key: 'amount', type: 'range', label: { 'pt-BR': 'Valor', en: 'Amount', es: 'Importe' }, min: 0, max: 2000, step: .5, format: (v, { n }) => n(v) }],
    steps: [{ id: 'start', duration: 0 }, { id: 'send', duration: 1.5 }, { id: 'end', duration: 0 }],
    render: ({ state, time, t, n }) => ({ html: LessonKit.diagram(LessonKit.node({ x: 20, y: 20, w: 260, title: t('account'), value: time.toFixed(2) }), { w: 300, h: 140 }), caption: t('sent', { amount: n(state.inputs.amount) }) })
  }, LessonKit.quiz({
    id: 'quiz', kicker: { 'pt-BR': 'Sua vez', en: 'Your turn', es: 'Tu turno' }, title: { 'pt-BR': 'Quanto resta?', en: 'What remains?', es: '¿Cuánto queda?' },
    question: { 'pt-BR': 'Quanto resta em A?', en: 'What remains in A?', es: '¿Cuánto queda en A?' },
    correct: 'left', options: [{ value: 'sent', label: '8' }, { value: 'left', label: '12' }, { value: 'all', label: '20' }],
    feedback: {
      left: { 'pt-BR': 'Isso: sobram 12.', en: 'Right: 12 remain.', es: 'Eso es: quedan 12.' },
      sent: { 'pt-BR': 'Esse foi o valor enviado.', en: 'That is what was sent.', es: 'Eso es lo enviado.' },
      all: { 'pt-BR': 'Esse era o saldo antes.', en: 'That was the balance before.', es: 'Ese era el saldo anterior.' }
    }
  }), {
    id: 'mock', kind: 'mock', kicker: { same: 'App' }, title: { 'pt-BR': 'No aplicativo', en: 'In the app', es: 'En la aplicación' },
    steps: [{ id: 'only', duration: 0, label: { 'pt-BR': 'Veja o saldo.', en: 'See the balance.', es: 'Mira el saldo.' } }],
    render: () => LessonKit.app({ title: 'App', body: '<div class="app-row">12</div>' })
  }]
}`;
// A question asked on a drawing: `time` is 0 while the question is open and runs after Check.
const ASKED = `{ root: '#lesson', lang: 'en', title: 'Queue', slides: [LessonKit.quiz({ id: 'ask', title: 'Predict', question: 'All workers have stopped. What happens to the order?', hint: 'Who takes orders out?', text: { queue: 'Queue' },
  correct: 'waits', options: [{ value: 'waits', label: 'It waits' }, { value: 'lost', label: 'It is lost' }], feedback: { waits: 'Yes: nobody takes it out.', lost: 'The queue keeps it.' },
  visual: { seconds: 1.5, draw: ({ time, t }) => LessonKit.diagram(LessonKit.node({ x: 10, y: 10, title: t('queue'), value: time.toFixed(2), qa: 'queue' }), { w: 250, h: 120 }) } })] }`;
const html = (config, before = '') => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${asset('player.css')}"></head><body><div id="lesson"></div>
<script src="${asset('motion.js')}"></script><script src="${asset('kit.js')}"></script><script src="${asset('player.js')}"></script><script>${before}window.lesson = LessonPlayer.create(${config});</script></body></html>`;

let browser, scratch, checks = 0;
const failures = [], only = options.only && String(options.only);
async function test(name, run) {
  if (only && !name.includes(only)) return;
  const pages = [];
  try { await run(async (file, context = {}) => {
    const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'pt-BR', ...context })).newPage();
    page.failures = []; page.on('pageerror', e => page.failures.push(e.message)); pages.push(page);
    await page.goto(pathToFileURL(file).href);
    await page.waitForFunction(() => window.lesson?.ready || window.lesson?.error, null, { timeout: 5000 });
    return page;
  }); checks++; }
  catch (error) { failures.push(name); console.error(`FAIL ${name}\n     ${String(error.message).split('\n').slice(0, 6).join('\n     ')}`); }
  finally { for (const page of pages) await page.context().close(); }
}
const file = async (name, content) => { const path = join(scratch, name); await writeFile(path, content); return path; };
const text = (page, selector) => page.locator(selector).first().textContent();
const lang = tag => `[data-lang="${tag}"]`;
const state = page => page.evaluate(() => window.lesson.getState());

try {
  browser = await launch(options);
  scratch = await mkdtemp(join(tmpdir(), 'lesson-view-'));
  const lesson = await file('lesson.html', html(FIXTURE));

  // ---- Short windows -------------------------------------------------------------------------------------------
  for (const example of ['mechanism.html', 'flow.html', 'object.html', 'dns/lesson.html']) await test(`short window: ${example}`, async open => {
    for (const height of [768, 625, 560, 500]) {
      const page = await open(join(root, 'examples', example), { viewport: { width: 1366, height } });
      const count = await page.evaluate(() => window.lesson.getManifest().slides.length);
      for (let slide = 0; slide < count; slide++) {
        const r = await page.evaluate(slide => { window.lesson.seek({ slide }); return { bottom: document.querySelector('[data-player="continue"]').getBoundingClientRect().bottom, phone: [...document.querySelectorAll('[data-player="scene"] .sc-only-narrow')].some(e => getComputedStyle(e).display !== 'none') }; }, slide);
        assert(r.bottom <= height + 1, `Continue is at ${Math.round(r.bottom)} px in a ${height} px window (screen ${slide})`);
        assert(!r.phone, `A wide window must show the wide drawing (${height} px, screen ${slide})`);
      }
    }
  });

  // ---- Questions on a drawing ----------------------------------------------------------------------------------
  await test('question on a drawing: frozen, then played, then explained', async open => {
    const page = await open(await file('asked.html', html(ASKED)));
    const at = (step, time) => page.evaluate(({ step, time }) => {
      window.lesson.seek({ slide: 0, step, time, inputs: { a: 'lost' } });
      const seen = document.querySelector('[data-qa-text="feedback"]');
      return { clock: document.querySelector('[data-qa-text="node-value"]').textContent, explained: !!seen && Number(getComputedStyle(seen).opacity) > .9, box: JSON.stringify(document.querySelector('.sc-ask svg').getBoundingClientRect()) };
    }, { step, time });
    const open0 = await at(0, 0), open1 = await at(0, 99), start = await at(1, 0), middle = await at(1, .75), end = await at(1, 99);
    assert.deepEqual([open0.clock, open1.clock, start.clock, middle.clock, end.clock], ['0.00', '0.00', '0.00', '0.75', '1.50'], 'The drawing waits for the answer and then plays');
    assert.deepEqual([open1.explained, middle.explained, end.explained], [false, false, true], 'The explanation comes after the outcome was seen');
    assert.equal(open1.box, end.box, 'Nothing moves when the explanation appears');
  });
  await test('question on a drawing: side by side on a laptop, in reading order on a phone', async open => {
    const places = async viewport => {
      const page = await open(await file('asked.html', html(ASKED)), { viewport });
      return page.evaluate(() => { window.lesson.seek({ slide: 0, step: 1, inputs: { a: 'lost' } }); const [ask, drawing, reply] = ['.sc-ask [data-qa-text="question"]', '.sc-ask svg', '.sc-ask [data-qa-text="feedback"]'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height }; }); return { ask, drawing, reply }; });
    };
    const laptop = await places({ width: 1366, height: 625 }), phone = await places({ width: 390, height: 844 });
    assert(laptop.ask.right < laptop.drawing.left && laptop.reply.right < laptop.drawing.left && laptop.ask.bottom < laptop.reply.top, 'Laptop: question and explanation on the left, drawing on the right');
    assert(laptop.drawing.height > 220, `Laptop: the drawing has room (${Math.round(laptop.drawing.height)} px)`);
    assert(phone.ask.bottom <= phone.drawing.top && phone.drawing.bottom <= phone.reply.top, 'Phone: question, drawing, explanation');
  });

  for (const [example, id] of [['mechanism.html', 'prediction'], ['flow.html', 'stopped'], ['object.html', 'half'], ['dns/lesson.html', 'error']]) await test(`question on a drawing, every language: ${example}`, async open => {
    for (const viewport of [{ width: 1366, height: 625 }, { width: 390, height: 844 }]) {
      const page = await open(join(root, 'examples', example), { viewport });
      for (const tag of await page.evaluate(() => window.lesson.getView().langs)) {
        const r = await page.evaluate(({ tag, id }) => {
          window.lesson.setLang(tag);
          const { slides } = window.lesson.getManifest(), slide = slides.findIndex(s => s.id === id), box = s => document.querySelector(s).getBoundingClientRect(), wrong = slides[slide].auditCases.at(-1).inputs;
          window.lesson.seek({ slide, step: 0, inputs: wrong }); const before = box('.sc-ask-visual > *'), scene = box('[data-player="scene"]'), question = box('.sc-ask-question'), check = box('[data-player="continue"]');
          window.lesson.seek({ slide, step: 1, inputs: wrong }); const after = box('.sc-ask-visual > *'), reply = box('.sc-ask-reply'), scene2 = box('[data-player="scene"]');
          return { cut: Math.max(scene.top - question.top, reply.bottom - scene2.bottom, before.bottom - scene.bottom, scene.top - before.top), moved: Math.abs(before.top - after.top) + Math.abs(before.height - after.height), check: check.bottom, drawing: before.top };
        }, { tag, id });
        assert(r.cut <= 0, `${tag} ${viewport.width}: text or drawing is cut by ${Math.round(r.cut)} px`);
        assert(r.moved < 1, `${tag} ${viewport.width}: the drawing moves by ${Math.round(r.moved)} px when the explanation appears`);
        assert(r.check <= viewport.height + 1 && r.drawing >= 0, `${tag} ${viewport.width}: the drawing and Check must be on screen together (Check ends at ${Math.round(r.check)} px)`);
      }
    }
  });

  // ---- Theme ---------------------------------------------------------------------------------------------------
  const scheme = page => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await test('theme follows the system until the viewer chooses', async open => {
    const page = await open(lesson, { colorScheme: 'light' }), light = await scheme(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await scheme(page); assert.notEqual(light, dark, 'System dark must change the page');
    await page.waitForSelector('[data-command="theme"][aria-pressed="true"]', { timeout: 2000 });
    await page.click('[data-command="theme"]');
    assert.equal(await scheme(page), light, 'The button flips what is on screen');
    await page.reload(); await page.waitForFunction(() => window.lesson?.ready);
    assert.equal(await scheme(page), light, 'An explicit choice survives a reload');
    await page.click('[data-command="theme"]');
    assert.equal(await scheme(page), dark);
    await page.emulateMedia({ colorScheme: 'light' });
    assert.equal(await scheme(page), light, 'Landing on the system theme goes back to following it');
  });
  await test('theme never reaches the scene markup', async open => {
    const page = await open(lesson);
    const markup = theme => page.evaluate(theme => { window.lesson.setTheme(theme); window.lesson.seek({ slide: 0, step: 1, time: .7 }); return document.querySelector('[data-player="scene"]').innerHTML; }, theme);
    assert.equal(await markup('light'), await markup('dark'));
  });
  await test('a lesson accent carries its light and dark shades', async open => {
    const page = await open(await file('accent.html', html(FIXTURE).replace('</head>', '<style>:root{--accent:light-dark(#0f766e,#5fd4c8)}</style></head>')));
    const soft = theme => page.evaluate(theme => { window.lesson.setTheme(theme); const e = document.createElement('i'); e.style.background = 'var(--accent-soft)'; document.body.append(e); const v = getComputedStyle(e).backgroundColor; e.remove(); return v; }, theme);
    const [light, dark] = [await soft('light'), await soft('dark')], channel = v => Number(v.match(/[\d.]+/g).slice(-3)[0]);
    assert(channel(light) > .7 && channel(dark) < .4, `${light} / ${dark}`);
  });

  // ---- Language ------------------------------------------------------------------------------------------------
  await test('first language comes from the browser, by region or base', async open => {
    for (const [locale, title] of [['es-MX', 'Cuentas'], ['en-GB', 'Accounts'], ['pt-PT', 'Contas'], ['fr-FR', 'Contas']]) {
      const page = await open(lesson, { locale });
      assert.equal(await text(page, '.lp-course'), title, locale);
      assert.equal(await page.title(), title);
    }
  });
  await test('switching translates everything on screen', async open => {
    const page = await open(lesson);
    await page.click(lang('en'));
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.equal(await text(page, '[data-player="title"]'), 'Money changes place');
    assert.equal(await text(page, '[data-player="caption"]'), '1,234.5 were sent.');
    assert.equal(await text(page, '[data-output="amount"]'), '1,234.5');
    assert.match(await text(page, '[data-player="continue"]'), /^Continue/);
    assert.equal(await page.getAttribute(lang('en'), 'aria-pressed'), 'true');
    await page.evaluate(() => window.lesson.seek({ slide: 2 }));
    assert.equal(await text(page, '.mock-app-bar em'), 'simulation');
    await page.click(lang('es'));
    assert.equal(await text(page, '.mock-app-bar em'), 'simulación');
    assert.equal(await text(page, '[data-player="caption"]'), 'Mira el saldo.');
  });
  await test('switching keeps position, answers and earlier inputs', async open => {
    const page = await open(lesson);
    await page.evaluate(() => { window.lesson.seek({ slide: 0, step: 2 }); window.lesson.updateInputs({ amount: 700 }); });
    await page.click('[data-player="continue"]');
    await page.click('[data-choice="a"][data-value="sent"]');
    await page.click('[data-player="continue"]');
    await page.waitForFunction(() => !window.lesson.playing);
    const before = await state(page);
    await page.click(lang('en'));
    assert.deepEqual(await state(page), before);
    assert.equal(await text(page, '[data-qa-text="feedback"]'), 'That is what was sent.');
    assert.equal(await page.getAttribute('[data-value="sent"]', 'aria-pressed'), 'true');
    await page.click('[data-slide="0"]');
    assert.equal((await state(page)).inputs.amount, 700, 'Inputs of another screen survive');
  });
  await test('switching mid-animation keeps playing to the end', async open => {
    const page = await open(lesson);
    await page.evaluate(() => { window.lesson.seek({ slide: 0, step: 0 }); window.lesson.nextStep(); });
    await page.waitForFunction(() => window.lesson.getState().time > .2);
    await page.click(lang('es'));
    assert(await page.evaluate(() => window.lesson.playing), 'The step must still be playing');
    await page.waitForFunction(() => !window.lesson.playing);
    const s = await state(page); assert(s.step === 1 && s.time === 1.5);
    await page.evaluate(() => { window.lesson.seek({ slide: 0, step: 1, time: .5 }); window.lesson.setLang('en'); });
    assert(!(await page.evaluate(() => window.lesson.playing)) && (await state(page)).time === .5, 'A paused frame stays exactly where it is');
  });
  await test('one key press is one step after several switches', async open => {
    const page = await open(lesson);
    await page.evaluate(() => window.lesson.seek({ slide: 0, step: 1 }));
    for (const tag of ['en', 'es', 'en']) await page.click(lang(tag));
    await page.keyboard.press('ArrowRight');
    const s = await state(page); assert(s.slide === 0 && s.step === 2, JSON.stringify(s));
  });
  await test('the choice is shared by lessons and ignored when a lesson lacks it', async open => {
    const page = await open(lesson);
    await page.click(lang('es'));
    await page.goto(pathToFileURL(await file('two.html', html(FIXTURE.replace("['pt-BR', 'en', 'es']", "['pt-BR', 'en']").replaceAll(/, es: '[^']*'/g, '')))).href);
    await page.waitForFunction(() => window.lesson?.ready);
    assert.equal(await text(page, '.lp-course'), 'Contas');
    await page.goto(pathToFileURL(lesson).href); await page.waitForFunction(() => window.lesson?.ready);
    assert.equal(await text(page, '.lp-course'), 'Cuentas', 'The unavailable choice was not overwritten');
  });
  await test('blocked storage does not break anything', async open => {
    const page = await open(await file('blocked.html', html(FIXTURE, "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });")));
    await page.click(lang('en')); await page.click('[data-command="theme"]');
    assert.equal(await text(page, '.lp-course'), 'Accounts');
    assert.deepEqual(page.failures, []);
  });
  await test('a single-language lesson keeps the short form and shows no switch', async open => {
    const page = await open(await file('single.html', html(`{ root: '#lesson', lang: 'en-US', title: 'One', slides: [{ id: 'a', title: 'Only', steps: [{ id: 's', label: 'Just this.', duration: 0 }, { id: 'z', label: 'And this.', duration: 0 }], render: () => '<p data-qa-text="x">x</p>' }] }`)));
    assert.match(await text(page, '[data-player="continue"]'), /^Continue/, 'en-US uses the English labels, not Portuguese');
    assert.equal(await page.locator('[data-lang]').count(), 0);
  });

  // ---- Screen readers ------------------------------------------------------------------------------------------
  await test('the visible voice is announced once a step rests', async open => {
    const page = await open(lesson);
    await page.click(lang('en'));
    await page.evaluate(() => window.lesson.seek({ slide: 1, step: 1, inputs: { a: 'all' } }));
    assert.equal(await text(page, '[role="status"]'), 'That was the balance before.');
    await page.evaluate(() => window.lesson.seek({ slide: 0, step: 2 }));
    assert.equal(await text(page, '[role="status"]'), '1,234.5 were sent.');
    await page.evaluate(() => { window.lesson.seek({ slide: 0, step: 0 }); window.lesson.updateInputs({ amount: 3 }); window.lesson.nextStep(); });
    assert(await page.evaluate(() => window.lesson.playing));
    assert.equal(await page.locator('[aria-live="polite"]').count(), 0, 'Only the status element announces');
  });
  await test('every drawing has a name', async open => {
    for (const example of ['mechanism.html', 'dns/lesson.html']) {
      const page = await open(join(root, 'examples', example));
      const unnamed = await page.evaluate(() => window.lesson.getManifest().slides.flatMap((s, slide) => { window.lesson.seek({ slide }); return [...document.querySelectorAll('[data-player="scene"] svg[role="img"]')].filter(e => !e.getAttribute('aria-label')).map(() => s.id); }));
      assert.deepEqual(unnamed, [], example);
    }
  });
  await test('the sources panel takes and returns focus', async open => {
    const page = await open(lesson), before = await state(page);
    await page.click('.lp-top [data-command="sources"]');
    assert(await page.evaluate(() => document.querySelector('[data-player="drawer"]').contains(document.activeElement)));
    await page.keyboard.press('ArrowRight');
    assert.equal((await state(page)).step, before.step, 'Lesson keys rest while the panel is open');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.command), 'sources');
  });

  // ---- Manifest for the tools ----------------------------------------------------------------------------------
  await test('the manifest speaks the current language and marks the right answer', async open => {
    const page = await open(lesson);
    const m = await page.evaluate(() => { window.lesson.setLang('en'); return window.lesson.getManifest(); });
    assert.equal(m.title, 'Accounts'); assert.equal(m.slides[0].title, 'Money changes place'); assert.deepEqual(m.langs, ['pt-BR', 'en', 'es']);
    assert.equal(m.slides[2].steps[0].label, 'See the balance.');
    const cases = m.slides[1].auditCases.filter(c => c.inputs.a);
    assert.deepEqual(cases.filter(c => c.correct).map(c => c.inputs.a), ['left']);
    assert.deepEqual(cases.map(c => c.inputs.a).sort(), ['all', 'left', 'sent'], 'Every answer is a scenario');
  });

  // ---- Authoring errors: fail at open, at once, with the reason -------------------------------------------------
  const broken = [
    ['missing translation', FIXTURE.replace(", es: 'Cuenta' }", ' }'), /move.*account.*es/s],
    ['placeholder mismatch', FIXTURE.replace("es: 'Se enviaron {amount}.'", "es: 'Se enviaron {total}.'"), /move.*sent.*amount/s],
    ['untranslated word', FIXTURE.replace("kicker: { same: 'DNS' }", "kicker: 'O mecanismo'"), /move.*kicker.*O mecanismo/s],
    ['missing quiz feedback language', FIXTURE.replace(", es: 'Eso es lo enviado.' }", ' }'), /quiz.*sent.*es/s],
    ['language without interface labels', FIXTURE.replaceAll("'es'", "'fr'").replaceAll(' es: ', ' fr: '), /fr.*next/s],
    ['right-to-left language', FIXTURE.replaceAll("'es'", "'ar'").replaceAll(' es: ', ' ar: '), /ar.*right-to-left/s],
    ['unknown text key', FIXTURE.replace("t('account')", "t('acount')"), /move.*acount/s],
    ['audit case for a step that does not exist', FIXTURE.replace('steps: [{ id: \'only\'', "auditCases: [{ id: 'full', inputs: {}, steps: ['onyl'] }], steps: [{ id: 'only'"), /mock.*full.*onyl/s],
    ['step no audit case reaches', FIXTURE.replace("id: 'mock', kind: 'mock',", "id: 'mock', kind: 'mock', auditDefault: false,"), /mock.*only/s]
  ];
  for (const [name, config, reason] of broken) await test(`error: ${name}`, async () => {
    assert.notEqual(config, FIXTURE, 'The fixture mutation must apply');
    const path = await file('broken.html', html(config)), started = Date.now();
    await assert.rejects(openLesson(browser, path), error => { assert.match(error.message, reason); return true; });
    assert(Date.now() - started < 5000, 'The reason must surface at once, not as a timeout');
  });
  await test('error text is shown to whoever opens the file', async () => {
    const page = await browser.newPage(); await page.goto(pathToFileURL(await file('shown.html', html(broken[0][1]))).href);
    assert.match(await text(page, '#lesson'), broken[0][2]); await page.close();
  });

  await test('a screen that fails later says so instead of keeping the previous drawing', async open => {
    const page = await open(await file('later.html', html(FIXTURE.replace("title: 'App', body", "title: t('nope'), body").replace('render: () => LessonKit.app', 'render: ({ t }) => LessonKit.app'))));
    await page.evaluate(() => { try { window.lesson.seek({ slide: 2 }); } catch { /* the page must explain it by itself */ } });
    assert.match(await text(page, '[data-player="scene"]'), /mock.*nope/s);
    assert.match(await page.evaluate(() => window.lesson.error), /mock.*nope/s);
    assert.equal(await page.evaluate(() => window.lesson.playing), false);
  });

  // ---- Texts and answers are taken literally ---------------------------------------------------------------------
  await test('kit text shows < and & as typed and keeps simple formatting', async open => {
    const page = await open(lesson);
    const shown = await page.evaluate(() => {
      const box = document.createElement('div'); document.body.append(box);
      const read = markup => { box.innerHTML = markup; return { text: box.textContent.trim(), term: box.querySelector('.sc-term')?.textContent, bold: box.querySelector('b,strong')?.textContent }; };
      const say = 'A <span class="sc-term">List<String></span> & a <b>Map</b>';
      return [LessonKit.hero({ say }), LessonKit.split({ say, visual: '' }), LessonKit.split({ say: 'x', read: say, visual: '' }), LessonKit.cards([{ text: say }], 9)].map(read);
    });
    for (const s of shown) { assert(s.text.includes('A List<String> & a Map'), s.text); assert.equal(s.term, 'List<String>'); }
  });
  await test('a quiz with numbers as values accepts the right click', async open => {
    const page = await open(await file('numbers.html', html(FIXTURE.replace("correct: 'left'", 'correct: 12').replace("value: 'sent'", 'value: 8').replace("value: 'left'", 'value: 12').replace("value: 'all'", 'value: 20').replace('left: {', '12: {').replace('sent: { \'pt-BR\': \'Esse', "8: { 'pt-BR': 'Esse").replace('all: {', '20: {'))));
    await page.evaluate(() => window.lesson.seek({ slide: 1, step: 0 }));
    await page.click('[data-choice="a"][data-value="12"]');
    await page.evaluate(() => window.lesson.seek({ slide: 1, step: 1, inputs: window.lesson.getState().inputs }));
    assert.equal(await page.locator('.sc-feedback.wrong').count(), 0);
  });
  await test('while playing, the reported state is the one on screen', async open => {
    const page = await open(lesson);
    const wrong = await page.evaluate(async () => {
      const seen = [], scene = document.querySelector('[data-player="scene"]');
      window.lesson.seek({ slide: 0, step: 1, time: 1.2 }); window.lesson.play();
      while (window.lesson.playing) { seen.push([window.lesson.getState(), scene.innerHTML]); await new Promise(requestAnimationFrame); }
      return seen.filter(([state, drawn]) => { window.lesson.seek(state); return scene.innerHTML !== drawn; }).map(([state]) => state);
    });
    assert.deepEqual(wrong, []);
  });

  // ---- Tools pin the view --------------------------------------------------------------------------------------
  await test('tools open a fixed view whatever the machine prefers', async () => {
    const { page } = await openLesson(browser, lesson, { width: 1440, height: 900 }, { lang: 'es', theme: 'dark', scale: 2 });
    assert.deepEqual(await page.evaluate(() => { const { lang, theme } = window.lesson.getView(); return { lang, theme, scale: devicePixelRatio }; }), { lang: 'es', theme: 'dark', scale: 2 });
    await page.close();
    const plain = await openLesson(browser, lesson);
    assert.deepEqual(await plain.page.evaluate(() => { const { lang, theme } = window.lesson.getView(); return { lang, theme }; }), { lang: 'pt-BR', theme: 'light' });
    await plain.page.close();
    await assert.rejects(openLesson(browser, lesson, undefined, { lang: 'de' }), /de/);
  });

  if (failures.length) { console.error(JSON.stringify({ ok: false, passed: checks, failed: failures })); process.exitCode = 1; }
  else console.log(JSON.stringify({ ok: true, checks, scope: 'player view: theme, language, short windows, screen-reader voice, authoring errors' }));
} catch (error) { console.error(error.stack || error.message); process.exitCode = 1; }
finally { await browser?.close(); if (scratch) await rm(scratch, { recursive: true, force: true }); }
