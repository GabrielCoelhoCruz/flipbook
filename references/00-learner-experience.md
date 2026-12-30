# Learner experience: what the person sees, reads and does

This guide overrides the others. A lesson can be correct, deterministic and audited and still fail, because the person does not know where to look, what to read or where to click. The first version of this skill produced exactly that: screens with paragraphs, source footers, five player buttons and terms used before they were defined. The content was right and the lesson was bad.

## 1. How a person learns from a screen

The principles below come from research on multimedia learning (Mayer) and cognitive load. Each one becomes a rule you can check.

| Principle | What it means | Rule in this skill |
|---|---|---|
| Limited attention | Working memory holds few new things at a time | One idea per screen; one guiding sentence per step; deeper explanation in a single block |
| Coherence | Anything that does not help gets in the way | No footers, citations, decorative captions, repeated text or extra text styles |
| Signalling | The eye needs to know where to go | One highlight at a time (the attention colour); everything else in a neutral tone |
| Segmenting | The learner controls the pace | Each click on Continue shows one step and stops |
| Pre-training | New terms before the mechanism | Define “page”, “leaf”, “token” on a screen of their own, with a drawing |
| Contiguity | Text close to what it explains | Labels inside the drawing; the step's sentence right under the scene, large |
| Redundancy | Reading the same text twice is tiring | One voice per step; the header is a label; a drawing label does not repeat the sentence |
| Worked example → practice | First watch it solved, then solve | A guided mechanism before any question |
| Retrieval | Remembering strengthens memory | Questions with choices and feedback that explains the cause |
| Concrete → abstract | A real situation before the model | Show the real tool or case (mock) before the diagram |

## 2. Navigation contract

The learner should never have to ask “now what?”.

- **One main action:** the **Continue →** button, always in the same place, with a label that says what will happen (“Check →” on a question, “Choose an answer” while blocked).
- **Continue** shows the next step of the screen and stops. On the last step it opens the next screen, which starts by playing its entrance.
- **Back** and **↺ replay** are secondary and discreet. The interface has no “Play scene”, “Pause” or “Restart scene”.
- Keyboard: → and space continue; ← goes back. While a control has focus, the keys belong to the control.
- Visible progress: a bar of segments at the top (one per screen) and dots for the steps of the current screen.
- On a practice screen, Continue stays blocked until there is an answer.

The included player implements this contract. Do not replace it with a media bar.

## 3. Calm text: more content, never clutter

The learner can read more, and often wants to. The problem is never the amount of text. It is text that is **visually cluttered**, with different sizes, colours, weights and places scattered over the screen. A screen with one well-set five-line paragraph is better than a screen with ten loose labels in six styles.

### One typographic voice

The whole lesson uses **one family** (plus the mono, only for code and terminal) and a **fixed scale** of at most four sizes per screen:

| Size | Role | Where | Class |
|---|---|---|---|
| Highlight | The idea of the screen, a number that matters | Large sentence of the explanation, hero number | `sc-say`, `sc-big` |
| Body | Explanation, deeper block, question, feedback | The screen's single text block | `sc-read`, `sc-sub`, `sc-feedback` |
| Label | Names of the parts of the drawing | Touching the object | SVG labels (one size only) |
| Note | Badges and units | Next to the value | `sc-note`, `sc-label` |

Text colours: ink (`--ink`), secondary (`--muted`), the subject colour only for **terms** (`sc-term`), and the attention colour only for **what is happening now**. Nothing beyond that in text. Weight: regular for body, semibold for highlights and labels; do not mix three weights.

### One voice per step (the rule broken most often)

The learner can never have two sentences competing, one above and one below, without knowing which to read. Each step has **one voice**, which lives in **one place**:

| Screen | Where the voice lives | What the rest of the screen shows |
|---|---|---|
| `diagram`, `mock`, `opening` with a drawing | The sentence under the drawing (`.lp-voice`), large, always in the same place | Only drawing, mock and labels of 1–3 words attached to the objects |
| `explain`, `hero`, the question of a `practice` | The column or the centre of the scene itself (`data-voice="scene"`; the kit already marks it). The sentence under the drawing disappears | Drawing and labels |
| `summary` | The sentence under the drawing; the cards are items, not lesson sentences | Short cards |

- The header (chapter · title) is a small, discreet **label**, never an explanatory sentence. It cannot repeat the voice.
- A drawing label names the thing (“Queue”, “Worker”); it does not explain and does not repeat the sentence. At most ~14 word labels per drawing; beyond that the eye has nowhere to land.
- Fixed text above and below at the same time is a defect, even when each one is “correct”. The same goes for information in the middle, at the sides and in the footer.
- The capture reports `TEXT_COMPETES` (a sentence in the scene and one under the drawing), `TEXT_REPEATS` (a label repeats the voice), `TITLE_REPEATS_VOICE` and `TOO_MANY_LABELS`.
- Acceptance test per screen: cover the voice with your hand; does the drawing alone repeat anything? Cover the drawing; does the voice repeat labels? If so, cut one of the two.

### How much text

| Place | Range | Note |
|---|---|---|
| Title | up to 12 words | States the idea or asks the screen's question |
| Kicker | up to 4 words | Chapter or type: “In practice”, “Your turn” |
| Step voice (under the drawing) | 1–2 sentences, up to 30 words | Says what to look at or what just happened |
| Deeper block (`read`) | up to ~5 lines (~90 words) | When the subject asks for more explanation; same style and place in the whole lesson |
| Total text painted in the scene | up to ~120 words (practice 140, summary 80) | Above that the screen becomes a book page: split it |
| Mocks | free | They are evidence with a look of their own; mark your own mocks with `data-qa-mock` |

The capture reports `TYPE_SIZES` (more than 4 sizes in the scene), `TEXT_COLORS` (more than 4 text colours), `FONT_FAMILIES` (more than one family besides the mono; the lettering of [hand-drawn drawings](04-visual-direction.md#3-scene-blocks-kitjs) counts apart), `TEXT_WALL`, `TITLE_TOO_LONG` and `CAPTION_TOO_LONG`. Depth can come from screens with a deeper block **and** from more screens and steps; never from untidy screens.

Forbidden on the screen: source citations, version notes in a footer, “Source: …”, documentation section numbers, a caption or label that repeats the step's voice. Sources go in the **Sources** panel (`sources` per screen). Mandatory honesty labels (“simulation”, “illustrative values”) go in as a short badge inside the mock or drawing.

## 4. Kinds of screen and rhythm

Every screen declares a `kind`. Each important concept goes through at least two kinds: one that explains it and another that shows it (drawing, mock or practice).

| `kind` | What for | What it looks like |
|---|---|---|
| `opening` | The lesson's question and what is at stake | A question as the title + a minimal animated drawing |
| `mock` | The subject as it really appears | Terminal, app, document or rebuilt screen (`LessonKit.terminal` / `app`), labelled as a simulation |
| `explain` | One term or one idea | Large sentence on the left + drawing on the right (`LessonKit.split`), or a central number or statement (`hero`) |
| `diagram` | The mechanism, step by step | Full-screen drawing (`LessonKit.diagram`), with a camera when it helps reading |
| `practice` | Predict or decide | Question + answer cards + causal feedback (`LessonKit.quiz`), on the drawing of the mechanism when there is one |
| `summary` | What to take away | 2–4 short cards (`LessonKit.cards`) |

Reference rhythm for one concept:

```text
mock (the real problem) → explain (term) → diagram (mechanism) → mock (the same case solved) → practice
```

Do not repeat the same kind more than three screens in a row. An interactive diagram counts as light practice; it does not replace the question.

## 5. Terms

- Before a technical term is used in a step's sentence, it must have appeared on an `explain` screen or be defined in that same step, with the drawing pointing at it.
- Exception: in the hook and the reveal, a name the learner already hears in daily life (“mRNA vaccine”, “DNS”, “1.0 engine”) may appear **as a name**; its meaning comes on the vocabulary screen, right after.
- Use `<span class="sc-term">` the first time the term appears.
- Analogies are bridges: say where they stop being true.

## 6. Mocks

A mock shows what the person would really find: the command in the terminal and its output, the app with the button, the document with the passage. It is the bridge between the lesson and the world.

- Use names, commands and output formats verified in the documentation (record them in `sources`). Values may be illustrative; the format may not.
- Label it: the kit puts the “simulation” badge in the corner.
- Typing and output appear at a readable pace (≈ 30 characters/s; output line by line) and the part that matters is highlighted (`hl`).
- One mock per concept, at the start (the problem) and, when possible, again at the end (the problem solved).

## 7. Composition

- **One focus per moment.** Only the element the sentence mentions gets the attention colour.
- **A compact group.** The content of a scene forms one block; no giant number in one corner and its caption in another. If there is a lot of empty space, enlarge the drawing or reduce the area.
- **The drawing fills the scene.** Size the viewBox to the content, with no empty margins. That also keeps the text readable on a phone.
- **Large type:** explanation sentence 24–34 px, drawing labels ≥ 18 px on desktop and ≥ 11 px as rendered on a phone, highlight numbers 44 px or more.
- **Camera** when the drawing is too big to read whole: frame the active level or object (`M.camera`), keeping the focus (`data-qa-focal`) inside the frame.

## 8. Natural movement

- Entrances: fade + a 10–14 px rise in 0.45–0.6 s (`M.enter`), in a short sequence (`M.stagger`, 60–180 ms).
- Travel: ease-in-out over 0.8–1.4 s; curved paths only when the path matters.
- Arrival: a pulse or light spring (`M.pulse`, `M.spring`) on the object that arrived.
- After a reveal, hold: the step ends and waits for the learner.
- Text never moves while it should be read; it enters and stays.
- No CSS transitions on scene elements: time comes from the player.

## 9. Experience checklist (run it on the storyboard)

For every screen on the boards of `scripts/review.mjs`:

1. In 3 seconds, can you say what the screen's idea is?
2. Is there one obvious place to look?
3. Is there **only one voice** (one place for the sentence), in a scale of at most four sizes and few colours? With the voice covered, does the drawing repeat anything? With the drawing covered, does the voice repeat labels? Is any text decorative or repeated? Remove it.
4. Does any term appear before it is defined?
5. Does the drawing fill the scene, without holes?
6. Does the step's voice say what to look at or what changed, without repeating the title?
7. Is it clear what to do now (Continue, choose, drag)?
8. Is the screen good-looking enough for someone to want to go on?

One “no” is a defect, with the same priority as a content error.
