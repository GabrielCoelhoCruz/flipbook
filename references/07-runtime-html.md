# HTML implementation and runtime contract

## Minimal architecture

1. **Model:** computes state and consequences from the inputs.
2. **Scene:** represents that state at a local instant, with the kit's blocks.
3. **Player:** guided navigation, time, inputs, sources.

You write the model and the scenes. The player and the kit come ready: adapt colour tokens in the lesson's `:root`; do not rewrite the navigation.

## Included files

| File | Responsibility |
|---|---|
| `templates/player.js` | Guided navigation (Continue/Back/↺), progress, controls, language, theme, sources panel, capture API |
| `templates/player.css` | Light/dark colour tokens, full-screen layout, typography, `sc-*` blocks, `mock`/`mock-app` mocks, short window, phone |
| `templates/hand.css` | Lettering of the hand-drawn look; link it after `player.css` when the lesson uses `LessonKit.hand` |
| `templates/fonts/` | Inter and Excalifont (Latin subsets) and their licences |
| `templates/motion.js` | `segment`, easings, `enter`, `stagger`, `spring`, `pulse`, `camera`, `typed`, `cubic`, `contain`, `seeded`, `escape` |
| `templates/kit.js` | `diagram`, `split`, `hero`, `terminal`, `app`, `quiz`, `cards`, `part`, `label`, `path`, `node`, `edge`, `packet`, `queue`, `rect`, `circle`, `line`, `op`, `rise`; the same ones in `LessonKit.hand`, [drawn by hand](04-visual-direction.md#two-looks) |
| `examples/mechanism.html` | Reference lesson in three languages with the six kinds of screen |
| `examples/object.html`, `examples/flow.html` | A real thing cut open, and a system of named boxes: one mechanism screen and one practice each |
| `scripts/pack.mjs` | Embeds local scripts, CSS, images and fonts in a single HTML file |

Script order: `motion.js`, `kit.js`, `player.js`, then the lesson's script.

## Configure the lesson

```js
window.lesson = LessonPlayer.create({
  root: '#lesson',
  langs: ['en', 'pt-BR', 'es'],         // the first one is the source language
  title: { en: 'Short lesson name', 'pt-BR': 'Nome curto da aula', es: 'Nombre corto de la clase' },
  text: { queue: { en: 'Queue', 'pt-BR': 'Fila', es: 'Cola' } },   // texts used on several screens
  sources: [{ id: 'doc', title: { same: 'RFC 1034' }, url: 'https://…', note: { en: '…', 'pt-BR': '…', es: '…' } }],
  slides: [{
    id: 'mechanism', kind: 'diagram',   // opening | mock | explain | diagram | practice | summary
    kicker: { en: 'The mechanism', 'pt-BR': 'O mecanismo', es: 'El mecanismo' },
    title: { en: 'Short statement of the screen', 'pt-BR': 'Afirmação curta da tela', es: 'Afirmación corta' },
    text: {                             // this screen's texts, next to the drawing that uses them
      moved: { en: 'A loses {value} and B receives {value}.', 'pt-BR': 'A perde {value} e B recebe {value}.', es: 'A pierde {value} y B recibe {value}.' }
    },
    sources: ['doc'],                   // appear in the Sources panel, never in the scene
    initialInputs: { amount: 8 },
    controls: [{ key: 'amount', type: 'range', label: { en: 'Amount', 'pt-BR': 'Valor', es: 'Importe' }, min: 0, max: 20, step: 1, format: (v, { n }) => n(v) }],
    auditCases: [{ id: 'maximum', inputs: { amount: 20 } }],
    steps: [{ id: 'initial', duration: 0 }, { id: 'transfer', duration: 1.8 }],
    render({ state, time, t, n, lang, motion }) {
      // Compute the model and return the complete scene + this step's sentence.
      return { html: LessonKit.diagram(`<text …>${t('queue')}</text>`, { w: 620, h: 480 }), caption: t('moved', { value: n(state.inputs.amount) }) };
    }
  }]
});
```

### Texts and languages

| Form | Use |
|---|---|
| `{ en: '…', 'pt-BR': '…', es: '…' }` | One text per language in `langs`. A missing one stops the lesson from opening, with the name of the screen and of the text |
| `{ same: 'DNS' }` | The same in every language on purpose: name, acronym, command |
| `'…'` | A lesson in one language only (`langs` with one item, or `lang: 'en'`), or text without words, such as `'R$ 8'` |

- `t('key', { value })` reads the screen's text or the general one and fills `{value}`. All languages of a text use the same placeholders. `{{` and `}}` print braces. A word passed as a value is also text: read it with `t()`.
- `n(number, options)` formats in the current language (`Intl.NumberFormat`): `n(0.2, { style: 'percent' })`.
- Whole sentences in `text`, with placeholders for the values. Word order changes from one language to another, so pieces glued with `+` break in translation.
- In the kit's blocks, `<` and `&` appear as they were written: `List<String>` is safe. Only simple formatting counts as markup: `b`, `strong`, `em`, `i`, `code`, `sub`, `sup`, `br` and `span` (that is how `sc-term` works). In SVG or HTML you write yourself, use `motion.escape(t('key'))` when the text may contain `<` or `&`.
- `lang` exists in `render` for rare cases, such as a different image per language.
- The player's labels already come in Portuguese, English and Spanish. Another language passes its own in `ui: { fr: { next: '…', … } }`; the error message lists the missing ones. The player only lays out text from left to right.

The visitor starts in the language chosen before, otherwise the browser's, otherwise the source language. Changing language or theme keeps the screen, step, time, answers and playback, and the choice holds for the next lessons opened from the same place.

### Screen fields

- `steps[k].duration` is the transition to step k; its end is the stopping point. A screen's first step plays on entry; use `duration > 0` to give it an entrance.
- `steps[k].cta` changes the label of the button that leads to that step (“Check”).
- `ready(state) === false` blocks Continue; `waitLabel` says what is missing. The kit's `quiz` already uses it.
- Controls: `choice` (cards, the default for choices), `range` (with a visible value; `format` or `unit`), `select`, `number`, `textarea`.
- There is no `description`: context text goes inside the scene (`split`, `hero`) or on another screen.
- `auditDefault: false` removes the default scenario from the capture when the defaults do not reach the steps (the `quiz` already does it); the `auditCases` cover the screen, and every step needs at least one. `steps: ['id']` limits a case to certain steps; `correct: true` marks the right answer for the PDF and the video.

## Navigation

| Action | Effect |
|---|---|
| Continue, → or space | If a step is playing: finishes it. Otherwise: plays the next step and stops. On the last step: opens the next screen at its start, playing its entrance |
| Back or ← | Goes back one step (final state). On the first step: final state of the previous screen |
| ↺ | Plays the current step again |
| Progress bar | Opens the chosen screen at its start |
| PT · EN · ES | Changes the language at the same point of the lesson (only appears with more than one language) |
| Theme | Switches between light and dark. Without a choice, follows the system |
| Sources | Opens the sources panel of the screen and the lesson; Esc or a click outside closes it |

Keys do nothing while a field has focus. With reduced motion, each step jumps to its final state.

## API the tools require

```text
lesson.ready / lesson.error / lesson.readyPromise
lesson.getManifest()              title, screens (kind), steps, inputs and auditCases, with the texts in the current language
lesson.getView()                  { lang, langs, theme, … }: the visitor's choice
lesson.setLang(tag) / lesson.setTheme('light' | 'dark' | 'system')
lesson.seek({slide,step,time,inputs})
lesson.getState()                 serialisable copy
lesson.updateInputs(patch)
lesson.proceed() / lesson.back() / lesson.replay()
lesson.nextStep({animate}) / lesson.previousStep() / lesson.reset() / lesson.play() / lesson.pause()
lesson.playing
```

Indexes start at zero. `seek` sets the whole state: missing inputs use the screen's defaults. A time beyond the duration goes to the end; a negative or non-finite one is an error. The scripts assume `[data-player="scene"]` and `[data-player="continue"]`.

## Pure render

The scene does not consult the network, the clock, the theme or the state of an earlier step: everything comes from `state`, `time` and the language. Earlier steps appear complete; for that, compute each step's progress from `state.step` (`state.step > k ? 1 : …`).

The player replaces the scene's content on every frame and restores the scroll of `data-qa-scroll` regions. Controls stay outside the scene, in the inputs area, so they do not lose focus.

## Mocks

- `LessonKit.terminal(state, time, script, { title, prompt, badge })`: `script[k]` are the lines of step k; `{ type: true, text, at, cps }` types, `{ text, at, cls, hl }` shows a line (classes `p`, `k`, `s`, `ok`, `warn`; `hl` highlights from a given instant, only during its own step; `keep: true` keeps the highlight in the following ones). The content is what the tool prints, so it is marked with `translate="no"`; if the real tool speaks the learner's language, pass lines read with `t()`.
- `LessonKit.diagram(body, { w, h, narrow: { body, w, h }, label })`: `narrow` is the version recomposed for the phone; `label` is what the screen reader says about the drawing (default: the screen's title).
- `LessonKit.app({ title, body, badge, note })`: app card; build the body with `.app-row`, `.app-btn`, `.app-toast`. The “simulation” badge comes already translated; `badge` replaces it (“illustrative values”).
- `LessonKit.quiz({ …, question, hint, options, correct, feedback, values })`: takes texts per language like any screen; `values: ({ n }) => ({ … })` fills the placeholders. `visual: { seconds, draw: ({ time, t, n }) => markup }` puts a drawing beside the question: `time` is 0 while the question is open and runs up to `seconds` after Check; the feedback enters after that. The labels of the drawing go in `text`. Return `LessonKit.diagram(…)`, close to square, so that the question, the drawing and the answers fit together on a phone.
- For other interfaces, build your own HTML inside `.sc-center` in the same visual language, with a simulation badge.

## Readiness and dependencies

Wait for fonts and resources (`resources`) before `lesson.ready`. Declare them in full, `resources: ['assets/map.png']`, so the packer can embed them. A resource that fails stops the lesson from opening and fails the check. A font other than the two included goes in as a local file with a compatible licence (`@font-face` with `url(assets/…)`; the packer embeds it). Classic scripts open on `file://`; modules and third-party libraries have to be bundled first.

## Production dependencies

Node.js 22+, Playwright, a usable Chromium and Sharp: `npm install` in the skill's folder installs the tested versions. To reuse an existing installation:

```bash
export LESSON_NODE_MODULES="/real/path/to/node_modules"
node scripts/check_env.mjs --channel chrome
```

## Packing

```bash
node scripts/pack.mjs work/source/lesson.html --out work/out/lesson.html
```

The packer refuses remote resources, CSS `@import`, modules and `srcset`. External links (sources in the panel) remain links: the lesson does not depend on them to work. The final file carries a security policy (CSP) that blocks all network access, so a forgotten resource fails during capture, and not on the recipient's computer.
