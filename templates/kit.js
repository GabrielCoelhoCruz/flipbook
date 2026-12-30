/* Scene kit: building blocks for the screen kinds of a guided lesson.
   Every function is pure: same state and time → same markup. Requires motion.js.
   Pass texts already translated: t('key') from render. Colours come from CSS tokens, never from here. */
(function (global) {
  'use strict';
  const M = global.LessonMotion, esc = M.escape;
  const op = v => `opacity="${M.clamp(v).toFixed(3)}"`;
  // Text for the learner to read. < and & are shown as typed, so "List<String>" or "a & b" are safe to write;
  // only simple formatting is markup: b, strong, em, i, code, sub, sup, br and span, plus entities such as &nbsp;.
  const FORMAT = /&lt;(\/?(?:b|strong|em|i|code|sub|sup|br|span)(?: (?:class|style|lang|translate)=&quot;[^&]*&quot;)*) ?\/?&gt;/g;
  const rich = text => esc(text).replace(FORMAT, (_, tag) => `<${tag.replaceAll('&quot;', '"')}>`).replace(/&amp;(#?\w+;)/g, '&$1');
  // SVG attributes for an element entering with fade + small rise (see M.enter).
  const rise = e => `opacity="${e.opacity.toFixed(3)}" transform="translate(0 ${e.y.toFixed(2)})"`;

  // One big statement or number in the middle of the screen.
  function hero({ big = '', say = '', sub = '', style = '' }) {
    return `<div class="sc-center" data-voice="scene" style="${style}">${big ? `<p class="sc-big" data-qa-text="big">${rich(big)}</p>` : ''}${say ? `<p class="sc-say" data-qa-text="say">${rich(say)}</p>` : ''}${sub ? `<p class="sc-sub" data-qa-text="sub">${rich(sub)}</p>` : ''}</div>`;
  }

  // Player label (translated by the player) unless the lesson passes its own badge text.
  const tag = badge => badge ? `<em>${esc(badge)}</em>` : '<em data-ui="simulation"></em>';
  // Terminal mock. The content is what the tool prints, so it is marked as not translatable. `script[k]` holds the lines shown during step k: earlier steps appear complete,
  // later steps are absent. A line is typed ({type:true,text,at,cps}) or shown ({text,at,cls,hl}).
  // A highlight (hl) belongs to its own step only, so one thing is lit at a time; `keep: true` keeps it.
  function terminal(state, time, script, { title = 'terminal', prompt = '$ ', badge = '' } = {}) {
    let out = '';
    script.forEach((lines, k) => {
      if (k > state.step) return;
      const t = k < state.step ? 1e9 : time;
      for (const line of lines) {
        if (t < line.at) continue;
        if (line.type) {
          const typed = M.typed(line.text, t, line.at, line.cps || 30), typing = typed.length < line.text.length;
          out += `<span class="p">${esc(line.prompt ?? prompt)}</span><span class="k">${esc(typed)}</span>${typing ? '<span class="cursor"></span>' : ''}\n`;
        } else {
          const e = M.enter(t, line.at, .35, 6), hl = line.hl !== undefined && t >= line.hl && (k === state.step || line.keep);
          out += `<span class="${line.cls || ''} ${hl ? 'hl' : ''}" style="${e.style};display:inline-block">${esc(line.text)}</span>\n`;
        }
      }
    });
    return `<div class="sc-center"><div class="mock" data-qa-text="terminal"><div class="mock-bar"><i></i><i></i><i></i><span translate="no">${esc(title)}</span>${tag(badge)}</div><pre translate="no">${out}</pre></div></div>`;
  }
  // App/screen mock: a device-like card with a title bar. `body` is HTML built from .app-* classes.
  function app({ title, body, badge = '', note = '' }) {
    return `<div class="sc-center"><div class="mock-app" data-qa-text="app"><div class="mock-app-bar"><b>${esc(title)}</b>${tag(badge)}</div><div class="mock-app-body">${body}</div></div>${note ? `<p class="sc-note">${esc(note)}</p>` : ''}</div>`;
  }

  // Practice screen with choice cards. Continue stays disabled until an answer exists;
  // the second step reveals feedback specific to the chosen answer. question, hint, feedback and option
  // labels take the same texts as any slide; `values: ({ n }) => ({ … })` fills their {placeholders}.
  // `visual: { seconds, draw: ({ time, t, n }) => markup }` asks the question on a drawing: `time` is 0 while the
  // question is open and runs up to `seconds` after Check, so draw(0) is the situation and the rest what really
  // happens. The feedback comes after it. Labels of the drawing go in `text`.
  function quiz({ id, kicker = '', title, question, hint, options, correct, feedback, sources, values, text = {}, visual = null }) {
    // A click hands back text, so an answer written as the number 12 is compared as '12' everywhere.
    options = options.map(o => ({ ...o, value: String(o.value) })); correct = String(correct);
    for (const o of options) if (!feedback[o.value]) throw new Error(`Quiz ${id}: feedback missing for ${o.value}`);
    if (!options.some(o => o.value === correct)) throw new Error(`Quiz ${id}: correct must be one of the options`);
    const wrong = options.filter(o => o.value !== correct), shown = visual?.seconds ?? 0; // when the outcome has been seen
    return {
      // The default (no answer) cannot reach the feedback step, so it is not a scenario by itself.
      id, kind: 'practice', ...(visual ? { layout: 'ask' } : {}), kicker, title, sources, initialInputs: { a: '' }, auditDefault: false,
      text: { ...text, question, ...(hint ? { hint } : {}), ...Object.fromEntries(options.map(o => [`feedback.${o.value}`, feedback[o.value]])) },
      controls: [{ key: 'a', type: 'choice', label: { ui: 'answerLabel' }, options }],
      auditCases: [{ id: 'no-answer', inputs: { a: '' }, steps: ['question'] }, { id: 'right', inputs: { a: correct }, correct: true }, ...wrong.map((o, i) => ({ id: i ? `wrong-${i + 1}` : 'wrong', inputs: { a: o.value }, steps: ['answer'] }))],
      ready: s => s.step > 0 || s.inputs.a !== '',
      steps: [{ id: 'question', duration: .6 }, { id: 'answer', duration: shown + .6, cta: { ui: 'check' } }],
      render({ state, time, t, n }) {
        const a = state.inputs.a, e = M.enter(state.step === 0 ? time : 9, 0, .5), f = M.enter(state.step === 1 ? time : 0, shown + .05, .5);
        const v = values?.({ n }), say = key => esc(t(key, v)), answered = state.step === 1 && a !== '';
        // The longest feedback is laid out invisibly before the answer, so nothing moves when it appears.
        const longest = options.map(o => say(`feedback.${o.value}`)).reduce((x, y) => y.length > x.length ? y : x);
        const fb = answered ? `<p class="sc-feedback ${a === correct ? '' : 'wrong'}" style="${f.style}" data-voice="scene" data-qa-text="feedback">${say(`feedback.${a}`)}</p>` : `<p class="sc-feedback" style="visibility:hidden" aria-hidden="true">${longest}</p>`;
        const ask = `<p class="sc-say" ${answered ? '' : 'data-voice="scene"'} data-qa-text="question">${say('question')}</p>${hint ? `<p class="sc-sub" data-qa-text="hint">${say('hint')}</p>` : ''}`;
        if (visual) return { html: `<div class="sc-ask"><div class="sc-ask-question" style="${e.style}">${ask}</div><div class="sc-ask-visual">${visual.draw({ time: state.step === 1 ? Math.min(time, shown) : 0, t, n })}</div><div class="sc-ask-reply">${fb}</div></div>` };
        return { html: `<div class="sc-center"><div class="sc-question" style="${e.style}">${ask}${fb}</div></div>` };
      }
    };
  }
  // Summary cards: [{icon, text, sub}], entering one after another.
  function cards(items, time) {
    return `<div class="sc-cards">${items.map((c, n) => `<div class="sc-card" style="${M.enter(time, .1 + n * .18, .55).style}" data-qa-text="card${n}"><b aria-hidden="true">${c.icon || ''}</b><p>${rich(c.text)}</p>${c.sub ? `<span>${rich(c.sub)}</span>` : ''}</div>`).join('')}</div>`;
  }

  // ---- Two pens. ---------------------------------------------------------------------------------------------
  // A pen decides how a line LOOKS; the parts below decide where it goes and when. `LessonKit` draws clean lines and
  // `LessonKit.hand` draws the same parts by hand (it needs hand.css for the lettering), with the same calls.
  // Shapes take { fill, stroke, width, dash, opacity } plus:
  //   shade (0–1): hatching in the stroke colour, which only the hand pen draws;
  //   seed: which hand-drawn variation. It never comes from time or position, so a line keeps its shape while it moves.
  const ink = ({ fill = 'none', stroke = 'none', width = 2, dash = '' }) => `fill="${fill}" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}`;
  const see = opacity => opacity === 1 ? '' : ` opacity="${opacity}"`;
  const px = v => Number(v).toFixed(1);
  const curveOf = (from, to, bend) => { const { c } = M.quad(from, to, bend, .5); return `M${from.x} ${from.y} Q${px(c.x)} ${px(c.y)} ${to.x} ${to.y}`; };
  // Any outline: an SVG path, or the points of a curve ([{x, y}, …]). It is read into absolute commands, so that the
  // hand pen can redraw it. A path that cannot be read stops the lesson with a reason instead of drawing something else.
  const NUMBERS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  const apart = (a, b) => Math.hypot(b.x - a.x, b.y - a.y), middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  function outline(d) {
    if (Array.isArray(d)) return d.map((p, i) => [i ? 'L' : 'M', [p]]);
    const out = [], fail = why => { throw new Error(`Kit path: ${why} in "${String(d).slice(0, 60)}"`); };
    let at = { x: 0, y: 0 }, start = at, handle = null; // handle: the last control point, which S and T mirror
    for (const [, letter, rest] of String(d).matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
      const kind = letter.toUpperCase(), size = NUMBERS[kind], all = (rest.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
      if (!out.length && kind !== 'M') fail('the first command must be M');
      if (size ? !all.length || all.length % size : all.length) fail(`${letter} takes ${size} numbers at a time`);
      if (kind === 'Z') { out.push(['Z', []]); at = start; handle = null; continue; }
      for (let i = 0; i < all.length; i += size) {
        const n = all.slice(i, i + size), base = letter === kind ? { x: 0, y: 0 } : at, point = k => ({ x: base.x + n[k], y: base.y + n[k + 1] });
        const mirror = as => handle?.as === as ? { x: 2 * at.x - handle.x, y: 2 * at.y - handle.y } : at;
        let as = kind, points, arc = '';
        if (kind === 'H') { as = 'L'; points = [{ x: base.x + n[0], y: at.y }]; }
        else if (kind === 'V') { as = 'L'; points = [{ x: at.x, y: base.y + n[0] }]; }
        else if (kind === 'S') { as = 'C'; points = [mirror('C'), point(0), point(2)]; }
        else if (kind === 'T') { as = 'Q'; points = [mirror('Q'), point(0)]; }
        else if (kind === 'A') { arc = `${px(n[0])} ${px(n[1])} ${n[2]} ${n[3]} ${n[4]} `; points = [point(5)]; }
        else { points = n.flatMap((_, k) => k % 2 ? [] : [point(k)]); if (kind === 'M' && i) as = 'L'; }
        out.push([as, points, arc]); at = points.at(-1); if (as === 'M') start = at;
        handle = points.length > 1 ? { ...points.at(-2), as } : null;
      }
    }
    if (!out.length) fail('nothing to draw');
    return out;
  }
  // Writes the commands again. `shift(distance along the outline)` moves each point; long straight lines then bow a little.
  function trace(commands, shift = null) {
    let s = 0, at = commands[0][1][0], first; // from its own first point: where the thing is does not matter
    const write = p => `${px(p.x)} ${px(p.y)}`, place = p => { const [x, y] = shift ? shift(s) : [0, 0]; return { x: p.x + x, y: p.y + y }; };
    const straight = (to, end) => {
      const len = apart(at, to); let bow = '';
      if (shift && len > 40) { s += len / 2; bow = write(place(middle(at, to))); s += len / 2; } else s += len;
      return `${bow ? `Q${bow} ` : 'L'}${write(end || place(to))}`;
    };
    return commands.map(([as, points, arc = '']) => {
      let d;
      if (as === 'Z') { d = `${shift ? straight(first.at, first.placed) : ''}Z`; at = first.at; return d; }
      if (as === 'L') d = straight(points[0]);
      else d = as + arc + points.map(p => { s += apart(at, p); at = p; const placed = place(p); if (as === 'M') first = { at, placed }; return write(placed); }).join(' ');
      at = points.at(-1); return d;
    }).join('');
  }
  const growing = p => p >= 1 ? '' : ` pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="${(1 - p).toFixed(4)}"`;
  const clean = {
    look: '', margin: 2,
    path({ d, p = 1, opacity = 1, ...o }) {
      const whole = trace(outline(d)); // also refuses a path that cannot be read
      return `<path d="${Array.isArray(d) ? whole : d}" ${ink(p > 0 ? o : { ...o, stroke: 'none' })} stroke-linecap="round" stroke-linejoin="round"${o.dash ? '' : growing(p)}${see(opacity)}/>`;
    },
    rect: ({ x, y, w, h, rx = 22, box = false, opacity = 1, ...o }) => `<rect ${box ? 'data-qa-box ' : ''}x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${ink(o)}${see(opacity)}/>`,
    circle: ({ cx, cy, r, opacity = 1, ...o }) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${ink(o)}${see(opacity)}/>`,
    // The line grows from its start as p goes 0→1. A dashed line shows whole.
    line({ from, to, bend = 0, p = 1, stroke = 'var(--muted)', width = 4, dash = '', opacity = 1 }) {
      const len = M.quadLength(from, to, bend);
      return `<path d="${curveOf(from, to, bend)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="${dash || px(len)}" stroke-dashoffset="${dash ? 0 : px(len * (1 - p))}"${opacity === 1 ? '' : ` stroke-opacity="${opacity}"`}/>`;
    },
    tip: (at, stroke) => `<path d="M-13 -9 L0 0 L-13 9" fill="none" stroke="${stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="translate(${px(at.x)} ${px(at.y)}) rotate(${px(at.angle)})"/>`,
    // The part that acts now: a halo and a tinted fill.
    part: ({ x, y, w, h, g, line, soft }) => `${g > .01 ? `<rect x="${x - 8 * g}" y="${y - 8 * g}" width="${w + 16 * g}" height="${h + 16 * g}" rx="${26 + 6 * g}" fill="${line}" opacity="${(.16 * g).toFixed(3)}"/>` : ''}
      ${clean.rect({ x, y, w, h, box: true, fill: g > .5 ? soft : 'var(--surface)', stroke: g > .01 ? line : 'var(--line)', width: (2 + 1.5 * g).toFixed(2) })}`,
    over: () => '', quiet: 'var(--muted)'
  };
  // Each hand-drawn line is drawn twice (a dashed one once), its ends and middle pushed a little by `seed`.
  const push = (seed, k, r) => (M.seeded(seed, k) - .5) * 2 * r;
  const seedOf = text => [...String(text)].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7);
  const roughLine = (a, b, seed, r) => `M${px(a.x + push(seed, 0, r))} ${px(a.y + push(seed, 1, r))} Q${px((a.x + b.x) / 2 + push(seed, 2, r * 1.6))} ${px((a.y + b.y) / 2 + push(seed, 3, r * 1.6))} ${px(b.x + push(seed, 4, r))} ${px(b.y + push(seed, 5, r))}`;
  const passes = (dash, draw) => draw(0) + (dash ? '' : draw(100));
  function roughBox({ x, y, w, h, rx, dash }, seed) {
    if (rx < h / 2 - 1) { // straight sides that cross a little at the corners
      const p = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], r = Math.min(3, w / 20, h / 12);
      return passes(dash, k => p.map((a, i) => roughLine(a, p[(i + 1) % 4], seed + i * 10 + k, r)).join(''));
    }
    const m = h / 2, r = Math.min(1.8, h / 14); // a pill: two straight sides and two round ends
    return passes(dash, k => { const j = i => px(push(seed + k, i, r)), at = (dx, dy, i) => `${px(x + dx + +j(i))} ${px(y + dy + +j(i + 20))}`;
      return `M${at(m, 0, 0)} L${at(w - m, 0, 1)} C${at(w + m * .32, 0, 2)} ${at(w + m * .32, h, 3)} ${at(w - m, h, 4)} L${at(m, h, 5)} C${at(-m * .32, h, 6)} ${at(-m * .32, 0, 7)} ${at(m + 5, 0, 8)}`; });
  }
  // Hatching sits on a grid fixed to the drawing, so it stays still while a level rises or falls.
  function hatch({ x, y, w, h }, seed, gap = 13) {
    let d = '';
    for (let c = Math.ceil((x + y + 7) / gap) * gap; c < x + y + w + h - 5; c += gap) {
      const q = c - x - y; d += roughLine({ x: x + Math.min(q, w), y: y + Math.max(0, q - w) }, { x: x + Math.max(0, q - h), y: y + Math.min(q, h) }, seed + c, 1);
    }
    return d;
  }
  // The wobble of an outline depends on the distance along it, so a thing keeps its shape while it moves.
  const wobble = (seed, r) => s => { const i = Math.floor(s / 40), f = s / 40 - i, q = f * f * (3 - 2 * f); return [0, 5000].map(k => M.lerp(push(seed, i + k, r), push(seed, i + 1 + k, r), q)); };
  function bounds(commands) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [, points, arc] of commands) for (const p of points) { const r = arc ? 2 * Math.max(...arc.split(' ', 2)) : 0; x0 = Math.min(x0, p.x - r); y0 = Math.min(y0, p.y - r); x1 = Math.max(x1, p.x + r); y1 = Math.max(y1, p.y + r); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const strokes = (d, stroke, width, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  const hand = {
    look: 'sc-hand', margin: 6,
    path({ d, fill = 'none', stroke = 'none', width = 2, dash = '', opacity = 1, shade = 0, p = 1, seed = 1 }) {
      const commands = outline(d), area = trace(commands), box = bounds(commands), r = Math.min(2, Math.max(box.w, box.h) / 25), clip = `kit-clip-${(seedOf(area) >>> 0).toString(36)}`;
      const hatching = shade > 0 ? `<clipPath id="${clip}"><path d="${area}"/></clipPath><g clip-path="url(#${clip})">${strokes(hatch(box, seed), stroke, 2, ` stroke-opacity="${(.3 * shade).toFixed(3)}"`)}</g>` : '';
      const line = k => strokes(trace(commands, wobble(seed + k, r)), stroke, width, dash ? ` stroke-dasharray="${dash}"` : growing(p));
      return `<g${see(opacity)}>${fill === 'none' ? '' : `<path d="${area}" fill="${fill}"/>`}${hatching}${stroke === 'none' || p <= 0 ? '' : passes(dash, line)}</g>`;
    },
    rect({ x, y, w, h, rx = 22, box = false, fill = 'none', stroke = 'none', width = 2, dash = '', opacity = 1, shade = 0, seed = 1 }) {
      if (w <= 0 || h <= 0) return '';
      const area = `<rect ${box ? 'data-qa-box ' : ''}x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx < h / 2 - 1 ? 4 : rx}" fill="${fill}"/>`;
      return `<g${see(opacity)}>${area}${shade > 0 ? strokes(hatch({ x, y, w, h }, seed), stroke, 2, ` stroke-opacity="${(.3 * shade).toFixed(3)}"`) : ''}${stroke === 'none' ? '' : strokes(roughBox({ x, y, w, h, rx, dash }, seed), stroke, width, dash ? ` stroke-dasharray="${dash}"` : '')}</g>`;
    },
    circle({ cx, cy, r, fill = 'none', stroke = 'none', width = 2, dash = '', opacity = 1, seed = 1 }) {
      const loop = k => { const e = Math.min(3, r / 14), a0 = push(seed + k, 9, .5) - 1.2, at = i => { const a = a0 + i * Math.PI / 2, q = r + push(seed + k, i, e); return { a, q, x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q }; };
        let p = at(0), d = `M${px(p.x)} ${px(p.y)}`;
        for (let i = 1; i <= 4; i++) { const n = at(i), t = .5523 * r; d += ` C${px(p.x - Math.sin(p.a) * t)} ${px(p.y + Math.cos(p.a) * t)} ${px(n.x + Math.sin(n.a) * t)} ${px(n.y - Math.cos(n.a) * t)} ${px(n.x)} ${px(n.y)}`; p = n; }
        return d; };
      return `<g${see(opacity)}><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>${stroke === 'none' ? '' : strokes(passes(dash, loop), stroke, width, dash ? ` stroke-dasharray="${dash}"` : '')}</g>`;
    },
    line({ from, to, bend = 0, p = 1, stroke = 'var(--muted)', width = 4, dash = '', opacity = 1, seed = 1 }) {
      const { c } = M.quad(from, to, bend, .5), r = Math.min(2, M.quadLength(from, to, bend) / 40);
      // Two paths in one group: each grows by itself, and where they cross the colour stays even.
      const one = k => strokes(`M${px(from.x + push(seed + k, 0, r))} ${px(from.y + push(seed + k, 1, r))} Q${px(c.x + push(seed + k, 2, r * 2.4))} ${px(c.y + push(seed + k, 3, r * 2.4))} ${px(to.x)} ${px(to.y)}`, stroke, px(width * .7), dash ? ` stroke-dasharray="${dash}"` : ` pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="${(1 - p).toFixed(4)}"`);
      return `<g${see(opacity)}>${passes(dash, one)}</g>`;
    },
    tip: (at, stroke) => strokes('M-15 -8 Q-7 -5 0 0 Q-5 5 -13 10', stroke, 3, ` transform="translate(${px(at.x)} ${px(at.y)}) rotate(${px(at.angle)})"`),
    // The part that acts now is the only one with colour and hatching; the others stay in pencil.
    part: ({ x, y, w, h, g, line, soft, seed }) => hand.rect({ x, y, w, h, box: true, fill: g > .5 ? soft : 'var(--surface)', stroke: g > .01 ? line : 'var(--muted)', width: (1.8 + 1.4 * g).toFixed(2), shade: g > .01 ? g : 0, seed }),
    // Letters over hatching: an edge in the background colour keeps the lines away from them.
    over: soft => ` stroke="${soft}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`, quiet: 'var(--ink)'
  };

  const TONES = Object.fromEntries(['accent', 'warm', 'good', 'bad'].map(tone => [tone, [`var(--${tone})`, `var(--${tone}-soft)`, `var(--${tone}-ink)`]]));
  function kitWith(pen) {
    // Full-width drawing. Size w×h to the content itself, with no empty margins: the drawing then
    // fills the scene on desktop and stays readable when it shrinks to a phone width.
    // `view` lets a camera frame part of the drawing; mark it so the checker knows clipping is
    // intended and only data-qa-focal must stay in frame. `scroll` is a last resort for drawings
    // that cannot be recomposed: a phone then pans a 760 px wide copy.
    // `narrow: { body, w, h }` is a recomposed version (e.g. stacked vertically) shown only on phones;
    // render both from the same state: CSS picks one, so render stays independent of the viewport.
    // `label` is what a screen reader says the drawing shows; without it the player uses the slide title.
    function diagram(body, { w = 1200, h = 560, view, camera = false, scroll = false, defs = '', narrow = null, label = '' } = {}) {
      const one = (b, box, cls) => `<svg class="${cls} ${pen.look}" viewBox="${box}" preserveAspectRatio="xMidYMid meet" role="img" ${label ? `aria-label="${esc(label)}"` : ''} ${camera ? 'data-qa-camera="camera follows the focus"' : ''}>${defs}${b}</svg>`;
      // A line on the very edge is half outside, and a hand-drawn one wobbles: the margin keeps the last side of a box in the picture.
      const frame = (w, h) => `${-pen.margin} ${-pen.margin} ${w + 2 * pen.margin} ${h + 2 * pen.margin}`;
      const wide = one(body, view || frame(w, h), narrow ? 'sc-only-wide' : '');
      // A phone must not look for a clip inside the desktop drawing, which is hidden there.
      const tall = narrow ? one(narrow.body.replaceAll('kit-clip-', 'kit-clip-n-'), narrow.view || frame(narrow.w, narrow.h), 'sc-only-narrow') : '';
      return `<div class="sc-full ${scroll ? 'sc-wide" data-qa-scroll="drawing scrolls on a phone' : ''}">${wide}${tall}</div>`;
    }
    // Copy on the left, visual on the right: the screen's single text region. `say` is the idea in one sentence;
    // `sub` a short complement; `read` an optional deeper explanation (up to ~5 lines) in the body style.
    function split({ say, sub = '', read = '', visual, kicker = '' }) {
      return `<div class="sc-split"><div class="sc-copy" data-voice="scene">${kicker ? `<p class="sc-label">${rich(kicker)}</p>` : ''}<p class="sc-say" data-qa-text="say">${rich(say)}</p>${sub ? `<p class="sc-sub" data-qa-text="sub">${rich(sub)}</p>` : ''}${read ? `<p class="sc-read" data-qa-text="read">${rich(read)}</p>` : ''}</div><div class="sc-visual ${pen.look}">${visual}</div></div>`;
    }
    // ---- Mechanism primitives: draw the system as real parts with real directions. ---------------------------
    // Everything below is pure SVG markup from (state, time). Coordinates are in the diagram's viewBox units.
    // node: a named component. `glow` (0–1) lights it while it is the one acting; `value` is a live readout
    // (a count, a status); `tone` picks the semantic colour (accent | warm | good | bad). `qa` names the box for the
    // checks and gives it a hand-drawn outline of its own.
    function node({ x, y, w = 230, h = 100, title, sub = '', value = '', glow = 0, tone = 'accent', enter = null, qa = '' }) {
      const [line, soft, strong] = TONES[tone] || TONES.accent, g = M.clamp(glow), e = enter ? rise(enter) : '';
      const cx = x + w / 2, qaT = qa ? `data-qa-text="${esc(qa)}"` : 'data-qa-text="node"', lit = g > .5 ? pen.over(soft) : '';
      return `<g ${e}>${pen.part({ x, y, w, h, g, line, soft, seed: seedOf(qa || 'node') })}
      <text x="${cx}" y="${y + (sub || value ? h * .42 : h * .58)}" text-anchor="middle" font-size="26" font-weight="700" fill="var(--ink)" ${qaT}${lit}>${esc(title)}</text>
      ${sub ? `<text x="${cx}" y="${y + h * .72}" text-anchor="middle" font-size="19" fill="${g > .5 ? pen.quiet : 'var(--muted)'}" data-qa-text="node-sub"${lit}>${esc(sub)}</text>` : ''}
      ${value !== '' ? `<text x="${x + w - 16}" y="${y + 30}" text-anchor="end" font-size="22" font-weight="700" fill="${strong}" data-qa-text="node-value"${lit}>${esc(value)}</text>` : ''}</g>`;
    }
    // part: a piece of a real thing (a piston, a valve, an ear cup) with its own outline `d`. It behaves like a node:
    // in pencil until `glow` says that it is acting. `fill` is its idle colour, so whatever lies behind it stays hidden.
    function part({ d, glow = 0, tone = 'accent', fill = 'var(--surface)', width = 2.4, qa = '', seed = seedOf(qa || 'part'), ...o }) {
      const [line, soft] = TONES[tone] || TONES.accent, g = M.clamp(glow);
      return pen.path({ d, fill: g > .5 ? soft : fill, stroke: g > .01 ? line : 'var(--muted)', width: (width + 1.2 * g).toFixed(2), shade: g, seed, ...o });
    }
    // label: the name of a part, written beside it. (x, y) is the middle of the text's height; `anchor` is the side the
    // text starts from, as in SVG. `to` is a point on the part: a thin line goes there from the text.
    function label({ x, y, text, sub = '', to = null, anchor = 'middle', glow = 0, tone = 'accent', enter = null, qa = 'label' }) {
      const [line, , strong] = TONES[tone] || TONES.accent, lit = glow > .5, stroke = lit ? line : 'var(--muted)', below = to && to.y > y;
      const from = anchor === 'middle' ? { x, y: y + (below ? (sub ? 44 : 20) : -20) } : { x: x + (anchor === 'start' ? -10 : 10), y };
      const pointer = to ? pen.line({ from, to, stroke, width: 2, opacity: .75, seed: seedOf(qa) }) + `<circle cx="${to.x}" cy="${to.y}" r="4" fill="${stroke}"/>` : '';
      return `<g ${enter ? rise(enter) : ''}>${pointer}<text x="${x}" y="${y + 8}" text-anchor="${anchor}" font-size="22" font-weight="650" fill="${lit ? strong : 'var(--ink)'}" data-qa-text="${esc(qa)}">${esc(text)}</text>${sub ? `<text x="${x}" y="${y + 33}" text-anchor="${anchor}" font-size="19" fill="var(--muted)" data-qa-text="${esc(qa)}-sub">${esc(sub)}</text>` : ''}</g>`;
    }
    // edge: a connection that DRAWS ON (its label sits BELOW the line so a packet never covers it) (p 0→1) with an arrowhead at its tip. When complete and `flow` (a time
    // value) is given, small dashes travel along it in the direction of the data.
    function edge({ from, to, p = 1, bend = 0, flow = null, tone = 'accent', dashed = false, label = '', seed = 1 }) {
      const q = M.clamp(p); if (q <= 0) return '';
      const [line] = TONES[tone] || TONES.accent, mid = M.quad(from, to, bend, .5);
      const base = pen.line({ from, to, bend, p: q, stroke: line, dash: dashed ? '2 12' : '', opacity: .45, seed });
      const run = flow !== null && q >= 1 ? `<path d="${curveOf(from, to, bend)}" fill="none" stroke="${line}" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 22" stroke-dashoffset="${px(-flow * 60)}"/>` : '';
      const tag = label && q >= 1 ? `<text x="${px(mid.x)}" y="${px(mid.y + 38)}" text-anchor="middle" font-size="19" fill="var(--muted)" data-qa-text="edge-label">${esc(label)}</text>` : '';
      return `<g>${base}${run}${pen.tip(M.quad(from, to, bend, q), line)}${tag}</g>`;
    }
    // packet: the thing that travels (a request, a row, a message), labelled with its REAL content. It leaves with
    // a small pop, follows the edge's curve with ease-in-out, leaves a fading trail and lands with a pulse.
    function packet({ from, to, bend = 0, p, label, tone = 'warm', w = 0 }) {
      const q = M.clamp(p); if (q <= 0) return '';
      const [line, soft] = TONES[tone] || TONES.warm, width = w || 28 + String(label).length * 10.5, h = 38;
      const one = (k, o, s) => { const pt = M.quad(from, to, bend, M.easeInOutCubic(M.clamp(q - k))); return `<rect x="${px(pt.x - width / 2 * s)}" y="${px(pt.y - h / 2 * s)}" width="${px(width * s)}" height="${px(h * s)}" rx="${px(h / 2 * s)}" fill="${line}" opacity="${o}"/>`; };
      const lead = M.quad(from, to, bend, M.easeInOutCubic(q)), pop = .85 + .15 * M.spring(M.segment(q, 0, .18)) + .1 * M.pulse(q, .88, .12);
      const trail = q < 1 ? one(.05, .14, .92) + one(.1, .07, .84) : '';
      return `<g>${trail}<g transform="translate(${px(lead.x)} ${px(lead.y)}) scale(${pop.toFixed(3)})">${pen.rect({ x: -width / 2, y: -h / 2, w: width, h, rx: h / 2, box: true, fill: soft, stroke: line, width: 2.5 })}<text y="7" text-anchor="middle" font-size="19" font-weight="650" fill="var(--ink)" data-qa-text="packet" data-qa-allow-overlap="1">${esc(label)}</text></g></g>`;
    }
    // queue: slots that fill one by one; `filled` may be fractional (the last slot grows in). Reads as "work waiting".
    function queue({ x, y, slots = 6, filled = 0, slotW = 54, slotH = 64, gap = 10, tone = 'warm', label = '' }) {
      const [line, soft] = TONES[tone] || TONES.warm, total = slots * slotW + (slots - 1) * gap;
      let out = label ? `<text x="${x + total / 2}" y="${y - 14}" text-anchor="middle" font-size="19" fill="var(--muted)" data-qa-text="queue-label">${esc(label)}</text>` : '';
      for (let i = 0; i < slots; i++) {
        const sx = x + i * (slotW + gap), f = M.clamp(filled - i), s = M.spring(f);
        out += pen.rect({ x: sx, y, w: slotW, h: slotH, rx: 12, stroke: 'var(--line)', width: 2.5, dash: f > 0 ? '' : '5 6', seed: i });
        if (f > 0) out += pen.rect({ x: +px(sx + slotW / 2 * (1 - s)), y: +px(y + slotH / 2 * (1 - s)), w: +px(slotW * s), h: +px(slotH * s), rx: 12, fill: soft, stroke: line, width: 2.5, shade: 1, seed: i + 50 });
      }
      return `<g>${out}</g>`;
    }
    return { diagram, split, node, part, label, edge, packet, queue, path: pen.path, rect: pen.rect, circle: pen.circle, line: pen.line };
  }
  const shared = { op, rise, hero, terminal, app, quiz, cards };
  global.LessonKit = Object.freeze({ ...shared, ...kitWith(clean), hand: Object.freeze({ ...shared, ...kitWith(hand) }) });
})(window);
