# Review and the repair cycle

One command does a whole round:

```bash
node $SKILL/scripts/review.mjs $WORK/source/lesson.html --work $WORK --channel chrome
```

It packs the lesson into `$WORK/out/lesson.html`, runs the checks and makes the boards to read by eye. It prints the problems, the boards to open and what to run next. Everything it writes is in `$WORK/qa`.

The quick part comes first: the check and the boards of the steps at rest. The slow part, the motion board and the audit, runs only when the quick part found no problems, since the frames of a drawing about to change are not worth taking.

| Part | Proves | Does not prove |
|---|---|---|
| Check: every language, light and dark, three windows (1440×900, 1366×625, 390×844) | No cuts, collisions, low contrast or untranslated words | A natural translation, a clear drawing |
| The same check on the way: ten instants per second of every step, in one view | No collision or cut on the way | That the movement tells the story |
| Audit | Same frame in any order, one step per click, every answer covered, nothing loaded from the network | Visual judgement or command of the subject |
| Boards | Nothing by themselves | They are for you to look at |

## 1. A round

1. **Run it** on the whole lesson.
2. **Open every board it lists, all in the same message.** Each board holds several screens, so this is 8 to 15 pictures for a short lesson.
   - *Desktop and phone boards*: the end of each step. Read them as the learner, with the [experience checklist](00-learner-experience.md#9-experience-checklist-run-it-on-the-storyboard). Most defects that matter show up here: too much text, an undefined term, a small drawing, a hole, two focuses.
   - *Motion boards*: one row per step, six instants from start to end. Cover the sentence: does the row still tell what happened? Do pieces that touch stay in touch? Does anything jump?
   - *Wrong answers*: does each feedback name the error and give the reason?
   - *Dark board and the other languages*: does anything vanish or overflow?
3. **Write down everything that is wrong**, from the printed problems and from your eyes, before touching the code.
4. **Fix it all in one edit**, using the amounts in the messages (“12 px, 31 in the drawing's units, past the left edge”).
5. **Run again with `--slides`** and the ids of the screens you changed. That takes seconds. Repeat until those screens are clean and look right.
6. **Finish with one round of the whole lesson**, without `--slides`. Only this one has the audit.

Collecting first matters: a round for each small defect is what makes a lesson slow to finish.

Doubtful about a detail? Open the single frame at full size: `$WORK/qa/motion` and `$WORK/qa/source` keep them, and `manifest.json` relates each one to its screen, step and instant.

Say what you looked at. “Reviewed” means that you opened the boards, not that the command ended well.

## 2. What the checker reads and reports

The checker reads markings in the HTML:

- `data-qa-text`: an essential block or label, not every word of a sentence.
- `data-qa-boundary`: limit of a content region.
- `data-qa-focal`: object whose cropping must be detected.
- `data-qa-scroll`: region that intentionally allows reading by scrolling.
- `data-qa-allow-overlap`: local exception with a reason in the value.
- `data-qa-box`: rectangle whose label has to fit inside.
- `translate="no"`: tool output, exempt from the search for untranslated words.

`LOW_CONTRAST_DIMMED` is a warning: text the scene dimmed on purpose. Confirm that it does not need to be read in that step.

Codes:

| Code | Meaning |
|---|---|
| `TEXT_OVERLAP` | Two marked texts overlap |
| `OUTSIDE_BOUNDARY` / `OUTSIDE_PAGE_WIDTH` | Text outside the scene or the page width; `data-qa-scroll` regions are exempt |
| `TEXT_CLIPPED` | Text exceeds an ancestor that cuts content, including the viewport of an `<svg>` |
| `TEXT_TOO_SMALL` | Rendered font below `--min-font` (default 11 px), with the SVG scale already applied |
| `LABEL_OVERFLOW` | The label exceeds its box (`data-qa-box`), usually in a longer language |
| `CONTROLS_BELOW_FOLD` | In a computer window taller than 480 px, the Continue button is below the fold |
| `TEXT_COMPETES` / `TEXT_REPEATS` / `TITLE_REPEATS_VOICE` | Two voices in the same step; a label or title that repeats the voice |
| `VOICE_HIDDEN` | The step returns a `caption`, but this screen's voice lives in the scene, so nobody sees the sentence: move it to the scene's text |
| `TOO_MANY_LABELS` | More than ~14 labels in a drawing |
| `TITLE_TOO_LONG` / `CAPTION_TOO_LONG` | Title > 12 words; step sentence > 30 words |
| `TYPE_SIZES` | More than 4 text-size steps in the scene (sizes within ~18% count as the same step) |
| `TEXT_COLORS` / `FONT_FAMILIES` | More than 4 text colours; more than one family besides the mono (hand-drawn drawings count apart: they have their own lettering) |
| `TEXT_WALL` | Text painted in the scene above ~120 words (practice 140, summary 80); mocks exempt |
| `SCENE_SPARSE` | In the screen's final state, the content takes less than 38% of the scene (mocks: 25%). The message names the side with room: change the proportions of the viewBox, since a larger drawing in a larger viewBox renders the same |
| `PAGE_HORIZONTAL_OVERFLOW` | The whole page scrolls horizontally |
| `FOCAL_CROPPED` | Focal object cut by the region |
| `UNCONTROLLED_ANIMATION` | CSS/Web Animations animation outside the control of the seek |
| `LOW_CONTRAST` | Text below 4.5:1 (3:1 if large) against the pixels behind it |
| `UNTRANSLATED` | A word on the screen that did not go through `t()`: move it to `text` or declare `{ same: … }` |
| `THEME_IN_MARKUP` | The drawing changes with the theme: replace the fixed colour or the reading of the theme with a token |
| `PAGE_ERROR` / `EXTERNAL_REQUEST` | Script error; attempt to reach the network |

`TEXT_TOO_SMALL` exists because an SVG with a fixed viewBox “fits” on a phone by shrinking labels to 4–6 px. That is not responsiveness.

Markings do not replace inspection. The checker detects cuts and basic rectangle collisions; it does not recognise by itself every overlap between arbitrary shapes or a conceptual error in a drawing.

Do not mark the whole scene as an exception to get a green report. If a collision is intentional, record which element belongs to which structure and inspect the result.

## 3. Repair

| Defect | Typical repair |
|---|---|
| Text collides | Reorganise the space, reduce content or split the step |
| The step's sentence contradicts the scene | Derive it from the same model and time condition |
| Too much text on the screen | Split into steps or screens; move context to another screen; sources to `sources` |
| Term used before it is defined | Insert an `explain` screen or define it in the step itself, with the drawing pointing at it |
| Drawing small or with holes | Fit the viewBox to the content, enlarge elements or use a camera |
| Number jumps | Reserve width and review rounding |
| Seek depends on the past | Remove accumulated increments and restore properties |
| A step advances twice | Separate navigation, playback and motion preference |
| Static scene with play | Redesign the demonstration of the mechanism |
| UI does not match the version | Revalidate the procedure and replace the evidence |

If a small screen is hard to fit, change the drawing or the words, not the threshold.

## 4. Numbers

When the lesson computes something (a balance, a pressure, a delay), confirm that the values on the boards are those of the brief. If the model has more than one formula, run it with Node on a few known cases before the first round.

## 5. The tools one by one

`review.mjs` uses these. Call them yourself to investigate:

```bash
node $SKILL/scripts/check.mjs LESSON --langs es --themes dark --viewports 390x844 --slides mechanism --channel chrome
node $SKILL/scripts/capture.mjs LESSON --out DIR --mode ends|keyframes|motion --fps 60 --slides mechanism --steps transfer --scenarios wrong --lang es --theme dark --viewports 768x1024 --channel chrome
node $SKILL/scripts/storyboard.mjs DIR/manifest.json --viewport 390x844 --scenario wrong
node $SKILL/scripts/contact_sheet.mjs DIR/manifest.json              # every frame of a fast movement
node $SKILL/scripts/audit.mjs LESSON --capture DIR/manifest.json --out audit.json --channel chrome
```

`ends` keeps the final instant of each step, `keyframes` five instants, `motion` every frame, or `--instants N` evenly spaced ones. Use 60 fps for a fast movement or an event near a frame boundary. The time comes from `lesson.seek`, never from waiting.

`review.json`, in the folder of a capture, can keep a recorded inspection (`pass` or `fail` with notes) bound to the exact images. `audit.mjs --require-visual` demands it. Use it when someone has to prove later that the lesson was inspected.

When editing the skill, run `npm test` in its folder. The tests plant defects (collision, low contrast, untranslated word, changed HTML, corrupted image) and confirm that each one is reported.

## 6. Before delivering

Open the final HTML in a real browser and use it: Continue during an animation, Back, ↺, a wrong answer, the sources panel, the language and the theme. State limits as they are: “it was not run in product X”, “viewport Y could not be checked”.
