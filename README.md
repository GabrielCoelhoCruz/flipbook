# flipbook

Ask your coding agent to teach you something and get a lesson you click through: one idea per screen, drawings that move, and questions you answer on the drawing.

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lesson-dark.png">
  <img src="docs/images/lesson-light.png" alt="A lesson screen: order #42 moves from the API to the queue in a hand-drawn diagram, with one sentence below it and a Continue button">
</picture></p>

```
/flipbook how DNS works
```

That is the whole request. The skill researches the topic, decides how long the lesson should be, writes it, draws it, and checks every screen before giving it to you. The result is one HTML file that opens offline in a browser.

## It draws the real thing

Ask about a pump and you get a pump, cut open where the action is. Software and ideas, which have no shape, are drawn as named boxes.

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/object-dark.png">
  <img src="docs/images/object-light.png" alt="A lesson screen: a bicycle pump cut open, the piston halfway down, the air inside squeezed, and the valve to the tyre still closed">
</picture></p>

## Predict first, then watch

Practice screens ask about a new case. You choose an answer, and the drawing plays what really happens. A wrong answer explains why.

<p><picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/practice-dark.png">
  <img src="docs/images/practice-light.png" alt="A practice screen: every worker has stopped, the learner answers that the order waits in the queue, and the drawing shows order #57 waiting there">
</picture></p>

## One file, several languages

Portuguese, English and Spanish are built in. Each viewer starts in their browser's language and in their system's light or dark theme, and can switch either one without losing their place.

![The same lesson screen on three phones: English in light, Portuguese in dark, Spanish in light](docs/images/phones.png)

## Install

You need Node.js 22 or newer, Chrome, and Claude Code or Codex. People who open a lesson only need a browser.

```bash
git clone https://github.com/GabrielCoelhoCruz/flipbook ~/.claude/skills/flipbook
cd ~/.claude/skills/flipbook
npm install
node scripts/check_env.mjs --channel chrome
```

For Codex, use `~/.codex/skills/flipbook` instead. To update, run `git pull` and `npm install` in that folder.

To use Playwright's own Chromium instead of Chrome, run `npx playwright install chromium` and leave out `--channel chrome`. The video export also needs ffmpeg.

## Use

`/flipbook` in Claude Code, `$flipbook` in Codex. Say what you want to learn and add anything you care about:

| You want | Say |
|---|---|
| A lesson on a topic | `/flipbook how noise-cancelling headphones work` |
| A lesson from a page or document | `/flipbook teach me this: <link or file>` |
| Several languages | `… in English, Portuguese and Spanish` |
| Shorter or longer | `… quick`, `… in depth` or `… in 20 screens` |
| Clean lines instead of the hand-drawn look | `… with a clean look` |
| A handout to print | `… and make a PDF` |
| A clip to post | `… and make a vertical video` |

The lesson is in the language you write in unless you name others. Its length comes from what your question needs: about 12 screens for "how does X work", more for using or running something.

It takes a while, because the agent looks at the screens and fixes what is wrong. Three lessons of 12 screens in one language took 10 to 14 minutes (headphones), 10 minutes (a message queue) and 28 minutes (the heart, which is much harder to draw).

## Share

Put the file on a site your team can open and send the link. On a computer, opening the file itself works too. Do not send the file to iPhones: their file preview does not run scripts and shows a blank page.

A lesson loads nothing from the internet and records nothing about who opens it.

## Try the examples

```bash
node scripts/pack.mjs examples/flow.html --out work/flow.html
```

Open `work/flow.html`, the lesson about orders in the pictures above. `examples/object.html` is the bicycle pump. `examples/mechanism.html` shows every kind of screen. `examples/dns/` has the clean look and keeps the brief, script and sources next to the finished lesson (English and Portuguese).

## Check a lesson

```bash
node scripts/check.mjs work/flow.html --channel chrome
```

It opens the lesson in every language, theme and window size and reports text that is cut, too small, overlapping, hard to read against its background, or left untranslated. It does not judge whether the lesson teaches well or whether a translation reads naturally. For that, someone has to read it.

## Change the skill

| Path | Purpose |
|---|---|
| `SKILL.md` | The instructions the agent follows |
| `references/` | Teaching, writing, visual, motion and review guides |
| `templates/` | Lesson player, drawing kit, motion helpers, styles, fonts, and the brief and script forms |
| `examples/` | Four lessons |
| `scripts/` | The one-command review (`review.mjs`) and the tools it uses, packaging, PDF, video and tests |

```bash
npm test
```

This runs the drawing-kit, player, viewer-choice, checker and tool tests, then checks the four examples in every view. It takes one to two minutes.

## Known limits

- The automatic checks run in Chrome only. Lessons need Chrome or Edge 123, Firefox 120 or Safari 17.5, or newer.
- On an iPhone, Safari's address bar can cover the bottom buttons of a practice screen until you scroll.
- The checks measure layout and find words left untranslated. They do not check facts, calculations or how good a translation is.
- Languages written from right to left are not supported.

## License

Flipbook is under the [MIT License](LICENSE). The bundled fonts keep their own, the SIL Open Font License: Inter ([`OFL.txt`](templates/fonts/OFL.txt)) and Excalifont, by Excalidraw ([`OFL-excalifont.txt`](templates/fonts/OFL-excalifont.txt)).
