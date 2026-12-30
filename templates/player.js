/* Guided lesson player. Inline with pack.mjs for a self-contained lesson.
   The learner sees one primary action (Continue) and one narration line; the
   capture tools drive the same state through seek/nextStep/play.
   Language and theme are the viewer's choice. Neither is part of the lesson state:
   changing them never moves the lesson, and render receives the language but not the theme. */
(function (global) {
  'use strict';
  const clone = value => structuredClone(value);
  // Interface labels by base language. A lesson in another language passes its own through `ui`.
  const UI = {
    pt: { next: 'Continuar', finish: 'Fim da aula', back: 'Voltar', replay: 'Rever animação', sources: 'Fontes', close: 'Fechar', answer: 'Escolha uma resposta', answerLabel: 'Resposta', check: 'Conferir', index: 'Progresso da aula', slide: 'Tela', keys: 'ou use → e ←', failed: 'Não foi possível preparar a aula', none: 'Esta tela não depende de fonte externa.', language: 'Idioma', dark: 'Modo escuro', simulation: 'simulação' },
    en: { next: 'Continue', finish: 'End of lesson', back: 'Back', replay: 'Replay animation', sources: 'Sources', close: 'Close', answer: 'Choose an answer', answerLabel: 'Answer', check: 'Check', index: 'Lesson progress', slide: 'Screen', keys: 'or use → and ←', failed: 'The lesson could not be prepared', none: 'This screen does not rely on an external source.', language: 'Language', dark: 'Dark mode', simulation: 'simulation' },
    es: { next: 'Continuar', finish: 'Fin de la clase', back: 'Volver', replay: 'Repetir animación', sources: 'Fuentes', close: 'Cerrar', answer: 'Elige una respuesta', answerLabel: 'Respuesta', check: 'Comprobar', index: 'Progreso de la clase', slide: 'Pantalla', keys: 'o usa → y ←', failed: 'No se pudo preparar la clase', none: 'Esta pantalla no depende de una fuente externa.', language: 'Idioma', dark: 'Modo oscuro', simulation: 'simulación' }
  };
  const RTL = ['Arab', 'Hebr', 'Thaa', 'Syrc', 'Nkoo', 'Adlm', 'Rohg'];
  const base = tag => String(tag).toLowerCase().split('-')[0];
  // {name} is replaced by a value; {{ and }} print a literal brace.
  const TOKEN = /\{\{|\}\}|\{(\w+)\}/g;
  const placeholders = text => [...text.matchAll(TOKEN)].map(m => m[1]).filter(Boolean).sort().join(', ');
  // The viewer's choice, shared by every lesson opened from the same place. Storage may be blocked.
  const STORE = 'lesson-view';
  const stored = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
  const store = patch => { try { localStorage.setItem(STORE, JSON.stringify({ ...stored(), ...patch })); } catch { /* the choice lasts for this visit */ } };

  function create(config) {
    const root = typeof config.root === 'string' ? document.querySelector(config.root) : config.root;
    try { return build({ ...config, root }); }
    catch (error) { if (root) root.textContent = error.message; throw error; }
  }
  function build({ root, title, slides, sources = [], lang = 'pt-BR', langs = [lang], ui = {}, text = {}, resources = [] }) {
    if (!root || !slides?.length) throw new Error('A mount element and slides are required');
    if (!langs.length) throw new Error('At least one language is required');
    const labels = {};
    for (const l of langs) {
      if (RTL.includes(new Intl.Locale(l).maximize().script)) throw new Error(`Language ${l} is written right-to-left; the player only lays out left-to-right text`);
      labels[l] = { ...UI[base(l)], ...ui[l] };
      const missing = Object.keys(UI.en).filter(key => !labels[l][key]);
      if (missing.length) throw new Error(`Language ${l} has no interface labels for: ${missing.join(', ')}. Pass them in ui: { '${l}': { … } }`);
    }
    // A text is a string (one-language lesson, or no words in it), { 'pt-BR': …, en: … },
    // { same: 'DNS' } when it is deliberately identical everywhere, or { ui: 'check' } for a player label.
    function check(where, value, dynamic = false) {
      if (value === undefined || value === null) return;
      if (typeof value !== 'object') {
        if (langs.length > 1 && /\p{L}{2,}/u.test(value)) throw new Error(`${where}: "${value}" is a single text in a lesson with ${langs.length} languages. Write one text per language (${langs.join(', ')}), or { same: '…' } if it must not change`);
      } else if (!('same' in value) && !('ui' in value)) {
        const missing = langs.filter(l => typeof value[l] !== 'string' || !value[l].trim());
        if (missing.length) throw new Error(`${where}: missing text in ${missing.join(', ')}`);
      }
      const used = langs.map(l => placeholders(read(value, l)));
      if (!dynamic && used.some(Boolean)) throw new Error(`${where}: {${used.find(Boolean)}} only works in text entries read with t()`);
      const odd = used.findIndex(u => u !== used[0]);
      if (odd > 0) throw new Error(`${where}: ${langs[0]} uses {${used[0]}} but ${langs[odd]} uses {${used[odd]}}`);
    }
    function read(value, l) {
      if (value === undefined || value === null) return '';
      if (typeof value !== 'object') return String(value);
      return 'same' in value ? String(value.same) : 'ui' in value ? labels[l][value.ui] : value[l];
    }
    const checkAll = (where, entries) => { for (const [key, value] of Object.entries(entries || {})) check(`${where}, text "${key}"`, value, true); };
    check('Lesson title', title); checkAll('Lesson', text);
    for (const s of sources) { check(`Source ${s.id}, title`, s.title); check(`Source ${s.id}, note`, s.note); }
    const ids = new Set();
    slides.forEach(slide => {
      if (!slide.id || ids.has(slide.id)) throw new Error('Slide IDs must be unique');
      ids.add(slide.id);
      if (typeof slide.render !== 'function' || !slide.steps?.length) throw new Error(`Invalid scene ${slide.id}`);
      const steps = new Set(), at = `Slide ${slide.id}`;
      slide.steps.forEach(step => {
        if (!step.id || steps.has(step.id) || !Number.isFinite(step.duration) || step.duration < 0) throw new Error(`Invalid step in ${slide.id}`);
        steps.add(step.id);
        check(`${at}, step ${step.id}, label`, step.label); check(`${at}, step ${step.id}, cta`, step.cta);
      });
      for (const key of ['title', 'kicker', 'chapter', 'waitLabel']) check(`${at}, ${key}`, slide[key]);
      for (const c of slide.controls || []) {
        check(`${at}, control ${c.key}, label`, c.label); check(`${at}, control ${c.key}, unit`, c.unit);
        for (const o of c.options || []) check(`${at}, control ${c.key}, option ${o.value}`, o.label);
      }
      checkAll(at, slide.text);
      const cases = slide.auditCases || [];
      for (const c of cases) for (const id of c.steps || []) if (!steps.has(id)) throw new Error(`${at}, audit case ${c.id}: there is no step "${id}"`);
      if (slide.auditDefault === false) for (const id of steps) if (!cases.some(c => !c.steps || c.steps.includes(id))) throw new Error(`${at}, step ${id}: no audit case reaches it, so no tool would look at it`);
      for (const id of slide.sources || []) if (!sources.some(s => s.id === id)) throw new Error(`Unknown source ${id} in ${slide.id}`);
    });

    const esc = global.LessonMotion.escape;
    const $ = role => root.querySelector(`[data-player="${role}"]`);
    const match = wanted => langs.find(l => l.toLowerCase() === String(wanted).toLowerCase()) || langs.find(l => base(l) === base(wanted));
    let tag = [stored().lang, ...navigator.languages].map(match).find(Boolean) || langs[0];
    // `marked` wraps every translated text in ⟦ ⟧ so the checker can find words that bypass translation.
    let marked = false, theme = 'system';
    const mark = value => marked && value ? `⟦${value}⟧` : value;
    const say = value => mark(read(value, tag));
    const label = key => mark(labels[tag][key]);
    const n = (value, options) => mark(new Intl.NumberFormat(tag, options).format(value));
    function t(key, values = {}) {
      const slide = slides[state.slide], entry = slide.text?.[key] ?? text[key];
      if (entry === undefined) throw new Error(`Slide ${slide.id}: there is no text "${key}"`);
      return mark(read(entry, tag).replace(TOKEN, (token, name) => {
        if (!name) return token[0];
        if (values[name] === undefined) throw new Error(`Slide ${slide.id}, text "${key}": no value for {${name}}`);
        // A value is outside the marks: a word passed as a value has to be translated on its own.
        return marked ? `⟧${values[name]}⟦` : values[name];
      }));
    }
    let state = { slide: 0, step: 0, time: 0, inputs: {} }, failure;
    let playing = false, sequence = false, clock = 0, raf = 0, renderedSlide = -1;
    const drafts = new Map();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)'), systemDark = matchMedia('(prefers-color-scheme: dark)');
    const short = l => langs.filter(o => base(o) === base(l)).length > 1 ? l : base(l).toUpperCase();
    const nativeName = l => new Intl.DisplayNames([l], { type: 'language' }).of(l);
    const switcher = langs.length < 2 ? '' : `<div class="lp-langs" role="group" data-ui-label="language">${langs.map(l => `<button data-lang="${l}" lang="${l}" title="${esc(nativeName(l))}" aria-label="${short(l)}, ${esc(nativeName(l))}">${short(l)}</button>`).join('')}</div>`;
    root.innerHTML = `<div class="lp" data-kind="">
<header class="lp-top"><p class="lp-course" data-player="course"></p><nav class="lp-progress" data-player="index" data-ui-label="index">${slides.map((_, i) => `<button data-slide="${i}"><span></span></button>`).join('')}</nav>
<div class="lp-tools">${switcher}<button class="lp-ghost lp-theme" data-command="theme" data-ui-label="dark"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/></svg></button><button class="lp-ghost" data-command="sources" aria-haspopup="dialog" data-ui="sources"></button></div></header>
<main class="lp-stage"><div class="lp-head"><p class="lp-kicker" data-player="chapter"></p><h1 data-player="title" data-qa-text="lesson-title"></h1></div>
<section class="lp-scene" data-player="scene" data-qa-boundary="scene"></section>
<p class="lp-voice" data-player="caption"></p>
<section class="lp-inputs" data-player="inputs"></section></main>
<footer class="lp-bar"><button class="lp-ghost lp-back" data-command="back">← <span data-ui="back"></span></button>
<div class="lp-narration"><div class="lp-dots" data-player="steps" aria-hidden="true"></div></div>
<button class="lp-ghost lp-replay" data-command="replay" data-ui-label="replay">↺</button>
<div class="lp-go"><button class="lp-primary" data-command="continue" data-player="continue"></button><span class="lp-keys" data-ui="keys"></span></div></footer>
<p class="lp-status" role="status" data-player="status"></p>
<dialog class="lp-drawer" data-player="drawer" closedby="any" data-ui-label="sources"><div class="lp-drawer-head"><h2 data-ui="sources"></h2><button class="lp-ghost" data-command="sources" data-ui="close"></button></div><div data-player="sources"></div></dialog></div>`;
    const fill = scope => {
      scope.querySelectorAll('[data-ui]').forEach(e => { e.textContent = label(e.dataset.ui); });
      scope.querySelectorAll('[data-ui-label]').forEach(e => { e.setAttribute('aria-label', label(e.dataset.uiLabel)); if (e.matches('button')) e.title = label(e.dataset.uiLabel); });
    };

    // ---- View: language and theme ----------------------------------------------------------------------------
    const resolvedTheme = () => theme === 'system' ? (systemDark.matches ? 'dark' : 'light') : theme;
    function setTheme(next) {
      if (!['light', 'dark', 'system'].includes(next)) throw new Error(`Unknown theme ${next}`);
      theme = next;
      if (theme === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
      root.querySelector('[data-command="theme"]').setAttribute('aria-pressed', String(resolvedTheme() === 'dark'));
    }
    // The button flips what is on screen. Landing on the system's own theme goes back to following it.
    function flipTheme() {
      const next = resolvedTheme() === 'dark' ? 'light' : 'dark', system = systemDark.matches ? 'dark' : 'light';
      setTheme(next === system ? 'system' : next); store({ theme });
    }
    // Redraws the current frame in another language. Position, time, answers and playback are not touched.
    function setLang(wanted, { mark: marks = false } = {}) {
      const found = match(wanted);
      if (!found) throw new Error(`Language ${wanted} is not in this lesson (${langs.join(', ')})`);
      tag = found; marked = marks;
      document.documentElement.lang = tag; document.title = read(title, tag);
      fill(root);
      $('course').textContent = say(title);
      root.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === tag)));
      root.querySelectorAll('[data-slide]').forEach((b, i) => b.setAttribute('aria-label', `${label('slide')} ${i + 1}: ${say(slides[i].title)}`));
      if (renderedSlide >= 0) { mountSlide(); render(); }
    }

    // ---- Lesson state ----------------------------------------------------------------------------------------
    function defaults(i) { return clone(slides[i].initialInputs || {}); }
    function normalize(i, inputs) {
      const result = { ...defaults(i), ...clone(inputs) };
      for (const control of slides[i].controls || []) {
        const key = control.key;
        if (control.type === 'range' || control.type === 'number') {
          const value = Number(result[key]);
          if (!Number.isFinite(value)) throw new Error(`Invalid numeric input ${key}`);
          result[key] = Math.max(control.min, Math.min(control.max, value));
        }
        if (control.options && !control.options.some(o => String(o.value) === String(result[key])) && result[key] !== '') throw new Error(`Invalid option ${key}`);
      }
      return result;
    }
    function getState() { return clone(state); }
    function duration() { return slides[state.slide].steps[state.step].duration; }
    const lastStep = () => state.step === slides[state.slide].steps.length - 1;
    const lastSlide = () => state.slide === slides.length - 1;
    // A practice step may hold the learner until an answer exists: slide.ready(state) === false.
    const blocked = () => !playing && slides[state.slide].ready?.(getState()) === false;
    function pause() {
      playing = false; cancelAnimationFrame(raf);
      updateBar();
    }
    function updateBar() {
      const slide = slides[state.slide], step = slide.steps[state.step];
      const go = $('continue'), wait = blocked();
      go.disabled = wait || (!playing && lastStep() && lastSlide());
      const following = lastStep() ? null : slide.steps[state.step + 1];
      go.textContent = wait ? say(slide.waitLabel) || label('answer') : !playing && !following && lastSlide() ? label('finish') : `${(!playing && say(following?.cta)) || label('next')} →`;
      root.querySelector('[data-command="back"]').disabled = state.slide === 0 && state.step === 0;
      root.querySelector('[data-command="replay"]').hidden = !(step.duration > 0);
    }
    // A screen that cannot be drawn says why, instead of leaving the previous drawing in place.
    function fail(error) {
      playing = false; cancelAnimationFrame(raf);
      failure = error.message; $('scene').textContent = `${label('failed')}: ${error.message}`; $('caption').textContent = '';
      throw error;
    }
    function render() { try { draw(); } catch (error) { updateBar(); fail(error); } }
    function draw() {
      const slide = slides[state.slide], step = slide.steps[state.step], scene = $('scene');
      const context = { state: getState(), slide, step, time: state.time, progress: step.duration ? Math.min(1, state.time / step.duration) : 1, motion: global.LessonMotion, t, n, lang: tag };
      const output = slide.render(context);
      // Rebuilding the scene would reset a scrollable diagram to 0 on every frame; keep the learner's position.
      const scrolled = renderedSlide === state.slide ? [...scene.querySelectorAll('[data-qa-scroll]')].map(e => [e.scrollLeft, e.scrollTop]) : [];
      scene.innerHTML = typeof output === 'string' ? output : output.html;
      fill(scene);
      scene.querySelectorAll('svg[role="img"]:not([aria-label])').forEach(e => e.setAttribute('aria-label', say(slide.title)));
      scene.querySelectorAll('[data-qa-scroll]').forEach((e, i) => { if (scrolled[i]) [e.scrollLeft, e.scrollTop] = scrolled[i]; });
      renderedSlide = state.slide;
      // One voice per step: the sentence lives under the drawing, unless the scene carries its own text
      // (split / hero / question mark theirs data-voice="scene"), in which case the bar sentence is hidden.
      const own = scene.querySelector('[data-voice="scene"]');
      root.querySelector('.lp').dataset.voice = own ? 'scene' : 'bar';
      const caption = (typeof output === 'string' ? null : output.caption) ?? say(step.label);
      if ($('caption').textContent !== caption) $('caption').textContent = caption;
      $('steps').innerHTML = slide.steps.length > 1 ? slide.steps.map((_, i) => `<i class="${i < state.step ? 'done' : i === state.step ? 'now' : ''}"></i>`).join('') : '';
      root.querySelectorAll('[data-output]').forEach(o => { const c = slide.controls.find(c => c.key === o.dataset.output), value = state.inputs[c.key]; o.textContent = c.format ? c.format(value, { t, n }) : n(value) + say(c.unit); });
      root.querySelectorAll('[data-choice]').forEach(b => b.setAttribute('aria-pressed', String(String(state.inputs[b.dataset.choice]) === b.dataset.value)));
      updateBar();
      // Screen readers hear the visible sentence once the step rests, not every animated value.
      if (!playing) { const spoken = own ? (own.innerText ?? own.textContent).replace(/\s+/g, ' ').trim() : caption; if ($('status').textContent !== spoken) $('status').textContent = spoken; }
    }
    function mountInputs() {
      const controls = slides[state.slide].controls || [];
      $('inputs').hidden = !controls.length;
      $('inputs').innerHTML = controls.map(c => {
        const id = `input-${state.slide}-${c.key}`, value = state.inputs[c.key], name = esc(say(c.label));
        if (c.type === 'choice') return `<div class="lp-choices" role="group" aria-label="${name}"><span class="lp-label">${name}</span>${c.options.map(o => `<button class="lp-choice" data-choice="${esc(c.key)}" data-value="${esc(o.value)}" aria-pressed="false">${esc(say(o.label))}</button>`).join('')}</div>`;
        if (c.type === 'select') return `<label class="lp-label" for="${id}">${name}</label><select id="${id}" data-input="${esc(c.key)}">${c.options.map(o => `<option value="${esc(o.value)}" ${String(value) === String(o.value) ? 'selected' : ''}>${esc(say(o.label))}</option>`).join('')}</select>`;
        if (c.type === 'textarea') return `<label class="lp-label" for="${id}">${name}</label><textarea id="${id}" data-input="${esc(c.key)}">${esc(value)}</textarea>`;
        const output = c.type === 'range' ? `<output for="${id}" class="lp-value" data-output="${esc(c.key)}"></output>` : '';
        return `<label class="lp-label" for="${id}">${name}</label><input id="${id}" data-input="${esc(c.key)}" type="${c.type === 'range' ? 'range' : 'number'}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${esc(value)}">${output}`;
      }).join('');
    }
    function mountSources() {
      const own = slides[state.slide].sources || [];
      const item = s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(say(s.title))}</a>${s.note ? `<p>${esc(say(s.note))}</p>` : ''}</li>`;
      $('sources').innerHTML = `<h3>${esc(say(slides[state.slide].title))}</h3>${own.length ? `<ul>${sources.filter(s => own.includes(s.id)).map(item).join('')}</ul>` : `<p>${label('none')}</p>`}${sources.length ? `<h3>${label('sources')}</h3><ul>${sources.map(item).join('')}</ul>` : ''}`;
    }
    function mountSlide() {
      const slide = slides[state.slide];
      root.querySelector('.lp').dataset.kind = slide.kind || '';
      root.querySelector('.lp').dataset.layout = slide.layout || 'stage';
      $('title').textContent = say(slide.title);
      $('chapter').textContent = say(slide.kicker || slide.chapter);
      $('index').querySelectorAll('button').forEach((b, i) => { b.className = i < state.slide ? 'done' : ''; i === state.slide ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
      mountInputs(); mountSources();
    }
    function place(query) {
      pause();
      const i = query.slide ?? 0;
      if (!Number.isInteger(i) || i < 0 || i >= slides.length) throw new Error('Slide index out of range');
      const k = query.step ?? 0;
      if (!Number.isInteger(k) || k < 0 || k >= slides[i].steps.length) throw new Error('Step index out of range');
      const time = query.time ?? slides[i].steps[k].duration;
      if (!Number.isFinite(time) || time < 0) throw new Error('Invalid local time');
      state = { slide: i, step: k, time: Math.min(time, slides[i].steps[k].duration), inputs: normalize(i, query.inputs || {}) };
      mountSlide();
    }
    function seek(query = {}) { place(query); render(); return getState(); }
    function updateInputs(patch) {
      pause(); state.inputs = normalize(state.slide, { ...state.inputs, ...patch });
      render(); return getState();
    }
    function tick(now) {
      if (!playing) return;
      state.time = Math.min(duration(), (now - clock) / 1000);
      const over = state.time >= duration(), rest = over && !(sequence && !lastStep());
      if (rest) pause();
      else if (over) { state.step++; state.time = 0; clock = now; }
      render();
      if (!rest) raf = requestAnimationFrame(tick);
    }
    // Plays from the current time and draws the first frame.
    function start(wholeScene) {
      sequence = wholeScene;
      if (reduced.matches || duration() === 0) { state.time = duration(); pause(); render(); return; }
      playing = true;
      clock = performance.now() - state.time * 1000;
      raf = requestAnimationFrame(tick);
      render();
    }
    function nextStep({ animate = true } = {}) {
      pause();
      if (lastStep()) return getState();
      state.step++; state.time = 0;
      if (animate) start(false); else { state.time = duration(); render(); }
      return getState();
    }
    function previousStep() { pause(); state.step = Math.max(0, state.step - 1); state.time = duration(); render(); return getState(); }
    function reset() { pause(); state.step = 0; state.time = 0; start(false); return getState(); }
    function play() {
      pause();
      if (state.time >= duration()) {
        if (lastStep()) { state.step = 0; state.time = 0; }
        else { state.step++; state.time = 0; }
      }
      start(true);
    }
    function replay() { pause(); state.time = 0; start(false); }
    function goToSlide(i, { atEnd = false } = {}) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      drafts.set(state.slide, state.inputs);
      const step = atEnd ? slides[i].steps.length - 1 : 0;
      place({ slide: i, step, time: atEnd ? undefined : 0, inputs: drafts.get(i) || {} });
      if (atEnd) render(); else start(false); // entering a screen plays its first step, then waits
    }
    // The single forward action: finish a running step, else advance a step, else the next screen.
    function proceed() {
      if (playing) { pause(); state.time = duration(); render(); return getState(); }
      if (blocked()) return getState();
      if (!lastStep()) return nextStep();
      if (!lastSlide()) goToSlide(state.slide + 1);
      return getState();
    }
    function back() {
      if (playing || state.step > 0) return previousStep();
      if (state.slide > 0) goToSlide(state.slide - 1, { atEnd: true });
      return getState();
    }
    // A modal dialog traps focus, closes with Escape and gives focus back to the button by itself.
    const toggleSources = () => { const drawer = $('drawer'); if (drawer.open) drawer.close(); else drawer.showModal(); };
    const commands = { continue: proceed, back, replay, sources: toggleSources, theme: flipTheme, nextStep, previousStep, reset, play, pause, previousSlide: () => goToSlide(state.slide - 1), nextSlide: () => goToSlide(state.slide + 1) };
    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || !root.contains(button) || button.disabled) return;
      if (button.dataset.lang) { setLang(button.dataset.lang); store({ lang: tag }); }
      else if (button.dataset.slide !== undefined) goToSlide(Number(button.dataset.slide));
      else if (button.dataset.choice) updateInputs({ [button.dataset.choice]: button.dataset.value });
      else if (commands[button.dataset.command]) commands[button.dataset.command]();
    });
    root.addEventListener('input', event => {
      const key = event.target.dataset.input;
      if (key) updateInputs({ [key]: event.target.type === 'range' || event.target.type === 'number' ? Number(event.target.value) : event.target.value });
    });
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      const action = { ArrowRight: proceed, ArrowLeft: back, PageDown: proceed, PageUp: back }[event.key];
      if (action) { event.preventDefault(); action(); }
      if (event.code === 'Space' && !event.target.closest('button,a,summary')) { event.preventDefault(); proceed(); }
    });
    systemDark.addEventListener('change', () => setTheme(theme));
    setTheme(['light', 'dark'].includes(stored().theme) ? stored().theme : 'system');
    setLang(tag);

    const api = {
      ready: false, seek, getState, updateInputs, nextStep, previousStep, reset, play, pause, replay, proceed, back, setLang, setTheme,
      get playing() { return playing; },
      get error() { return failure; },
      getView: () => ({ lang: tag, langs: [...langs], theme, resolvedTheme: resolvedTheme() }),
      // Texts come resolved in the current language.
      getManifest: () => ({ title: say(title), lang: tag, langs: [...langs], ui: { ...labels[tag] }, sources: sources.map(s => ({ ...s, title: say(s.title), note: say(s.note) })), slides: slides.map(s => ({ id: s.id, kind: s.kind || '', kicker: say(s.kicker || s.chapter), title: say(s.title), sources: clone(s.sources || []), auditDefault: s.auditDefault !== false, steps: s.steps.map(step => ({ ...step, label: say(step.label), cta: say(step.cta) })), initialInputs: clone(s.initialInputs || {}), auditCases: clone(s.auditCases || []) })) }),
      getCaptureRoot: () => $('scene')
    };
    api.readyPromise = Promise.all([
      // Every declared font, not only those already in use: another language may need a weight later.
      Promise.allSettled([...document.fonts].map(font => font.load())),
      ...resources.map(src => new Promise((resolve, reject) => { const image = new Image(); image.onload = resolve; image.onerror = () => reject(new Error(`Asset failed: ${src.slice(0, 100)}`)); image.src = src; }))
    ]).then(() => { place({ slide: 0, step: 0, time: 0 }); start(false); api.ready = true; return api; }).catch(fail);
    return api;
  }
  global.LessonPlayer = Object.freeze({ create });
})(window);
