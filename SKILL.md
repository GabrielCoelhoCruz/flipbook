---
name: flipbook
description: Builds a guided interactive lesson on any subject as one offline HTML file, with short screens, a single Continue button, realistic mocks, animated diagrams, practice with feedback, a light/dark theme and a language switch (Portuguese, English, Spanish), then reviews it frame by frame. Use when the user wants to learn a subject this way ("aula interativa", "interactive lesson", "clase interactiva"), turn material into such a lesson, or translate one for a team that speaks several languages.
---

# Flipbook

A short request starts a full production: a lesson the learner **wants** to follow, always knowing what to look at, what to read and where to click, and after which they can apply the concept. An ugly, crowded or confusing screen is a defect with the same priority as a factual error.

Two complaints from real learners set the bar:

1. **One voice per step.** The sentence of the step lives in one place. The header is a label. Drawing labels name things and leave the sentence to the voice.
2. **Movement that proves the mechanism.** The real thing travels between named parts and the state changes because of it. Cover the sentence and the movement still tells what happened ([motion §0](references/05-motion.md)).

The guides in `references/` apply to a lesson in any language.

## Intake: start from the request

The person says what they want to learn. The rest is your work. Ask one thing, and only when it is missing: **what do you want to learn today?** (a topic, problem, question, tool or material).

**Language.** Use the languages the request names, otherwise the one it is written in. Portuguese, English and Spanish are built in, and one file can hold several. The first one is the **source language**: the script is written and approved in it. Each viewer gets their browser's language and can switch.

**Length.** Choose the depth in the brief, once the dependency map shows what the answer needs:

| Depth | The request needs | Typical requests | Short screens |
|---|---|---|---|
| 1 | One central mechanism, one real case, one application | "how does X work", "what is X", "why does X happen" | 10–14 |
| 2 | The mechanism and its variations, a solved real case, two practices | "how do I use, configure, choose or fix X" | 18–26 |
| 3 | Several chained mechanisms, limits, operation, transfer | "X in depth", "run X in production", a chapter or a course | 30–40 |

Take the smallest depth that answers the request; what stays out becomes the next lesson. What the person says about length wins: "quick" is 1, "in depth" is 3, and an exact number of screens is respected.

Then say in one line what is coming (languages, number of screens, what stays out) and keep working.

Infer the rest too: the **tone** (a technical learner gets the mechanism directly, without stories) and the **platform** (someone who says "desktop only" gets no phone review). A general request followed by "more technical" is a series: same case, same names. Depth comes from more screens and steps and, when the subject asks for it, one well-composed deeper block. It is not a measure of what the learner already knows.

Skip the intake when the task is to edit this skill, or to translate or fix an existing lesson.

## Read before starting

| When | Resource | Gives you |
|---|---|---|
| **Always, first** | [Learner experience](references/00-learner-experience.md) | Navigation contract, text budget, screen kinds, composition |
| **Always, before the brief** | [Lesson arc](references/10-lesson-arc.md) | The 7 decisions and 8 movements |
| **Always, before the script** | [Writing](references/11-writing.md) | Titles, step sentences, terms, feedback, translation |
| **Always, at each gate** | [Quality and gates](references/12-quality-and-gates.md) | 1–5 rubric, gates G1–G5, typical model failures |
| **Always, before code** | `examples/mechanism.html`, and the one closest to the subject: `examples/object.html` or `examples/flow.html` | `mechanism`: the API and every screen kind. `object`: a real thing cut open, with pieces that move together. `flow`: a system without a shape, as named boxes and what travels between them. Study the form and choose your own theme. (`examples/dns/` keeps a whole process, from brief to lesson, in the clean look) |
| Before the brief | [Didactics](references/01-didactics.md) | Objectives, prerequisites, progression |
| When researching | [Sources and interfaces](references/02-sources-and-interfaces.md) | Evidence, versions, honest mocks |
| When scripting | [Screen script](references/03-screen-script.md) | Sentence · image · kind table; steps |
| When drawing | [Visual direction](references/04-visual-direction.md) | Light/dark tokens, kit blocks, hand-drawn or clean look, which diagram for which idea, geometry |
| When animating | [Motion](references/05-motion.md) (§0 first) and [Recipes](references/06-motion-recipes.md) | Real things and systems in motion, timing, easing, camera |
| When implementing | [Runtime and HTML](references/07-runtime-html.md) | Player, texts per language, kit, capture API |
| Before delivering | [Capture and review](references/08-capture-and-review.md) | A review round, what the checker reports, repairs |
| To judge | [Criteria and failures](references/09-criteria-and-failures.md) | Acceptance criteria |

## Production pipeline

`$SKILL` is this folder. `$WORK` is the lesson's own folder, **outside the skill**. Use absolute paths; on Windows write them as `C:/…` in every shell, since Node does not read `/c/…`.

1. **Prepare.** Run `check_env.mjs`. When Playwright or Sharp is missing, run `npm install` in `$SKILL`, or point `LESSON_NODE_MODULES` at a `node_modules` that has both. Done when the check passes.
2. **Research and decide (gate G1).** Fill `$WORK/brief.md` from `templates/brief.md`: the 7 decisions of the [arc](references/10-lesson-arc.md), one single case with computed results, the depth and its reason, primary sources in `$WORK/sources.json`. For software, verify every command, name and output format the mocks will show, running them when you can. With several languages, fill the glossary: every term that will appear, in each language, before anything is written.
3. **Script (gate G2).** Fill `$WORK/script.md` from `templates/script.md` in the source language: one row per step. Do the [read-aloud test](references/11-writing.md#10-read-aloud-test). Done when every term is defined before it is used, every concept has a mock or drawing, statements about the case stay about the case, screen kinds alternate, and every mechanism step says what moves. The lesson becomes good or bad here.
4. **Translate.** With the source script approved by gate G2, write the other languages from the glossary, sentence by sentence, following [writing §11](references/11-writing.md#11-translation). Mocks, labels, controls and feedback included.
5. **Set up.** Copy `templates/` to `$WORK/source/templates/`. The lesson is `$WORK/source/lesson.html`, in the form of `examples/mechanism.html` with `templates/…` paths. The model is computed inside `render`, the subject's palette goes in the `:root` tokens, and the player stays as it is. Drawings are hand-drawn unless the learner has to measure them or the user prefers clean lines ([two looks](references/04-visual-direction.md#two-looks)).
6. **Draw it first (gate G3).** Start the lesson with one screen, the central mechanism: write the one function that draws the thing, as a sketch at rest with round coordinates, run `review.mjs` on it, and correct the shapes by looking. Then make the brief's one number move it, step by step. Go on when, with the labels hidden, the thing and what it is doing are recognisable, in light, in dark and on the phone. Settle type and palette here too.
7. **Build the rest in one go.** Write every remaining screen, reusing that drawing whole or cropped. Movement comes from `templates/motion.js` and the kit: `part` and `path` for a real thing, `node`, `edge`, `packet` and `queue` for a system. Entrances are calm and only present the parts. The step ends at rest.
8. **Review in rounds (gate G4).** One round is `review.mjs`: it packs the lesson, runs every automatic check and prepares the boards ([how](references/08-capture-and-review.md)):
   - Open every board it lists, all in one message. Go screen by screen with the [experience checklist](references/00-learner-experience.md#9-experience-checklist-run-it-on-the-storyboard), then in the [three roles](references/12-quality-and-gates.md#4-self-critique-in-three-roles).
   - Cover the voice, then the drawing: each must stand without repeating the other. On the motion board, cover the sentence and confirm the movement still tells the story.
   - Put the machine's problems and your own in one list, fix the whole list in one edit, and run again with `--slides` and the screens you changed, as its last line says. Each message carries the size of the repair: apply that amount.

   Done when one round of the whole lesson, without `--slides`, reports no problems, its boards pass the checklist, and every rubric dimension scores ≥ 4.
9. **Deliver (gate G5).** Open the packed HTML in the user's browser unless they asked otherwise. Deliver only that file. Script, captures and reports stay in `$WORK`; say that the captures can be deleted.

Script, keyframes and ordinary aesthetic choices are yours to decide without asking for approval. The lesson works without sound; audio, video and 3D enter only when they serve the objective.

## Invariants

**Experience**
- Complete arc with a single case: hook, reveal, vocabulary, model, mechanism, real proof, practice, closing.
- One main action (Continue), always in the same place. The learner never has to pause, play or restart.
- One idea per screen, one guiding sentence per step, **one voice in one place**: under the drawing, or in the scene's own text column.
- Drawing labels have 1–3 words, at most ~14 per drawing. At most 4 text sizes and one text region per screen. Long text fits in a single deeper block.
- Every technical term is defined, with a drawing, before it is used.
- **A thing with a shape is drawn with that shape**, cut open where the action is ([how](references/04-visual-direction.md#6-objects-and-physical-mechanisms)). Named boxes are for what has none: a server, a stage, an idea.
- The drawing fills the scene. On a desktop or laptop window the whole screen fits without scrolling. Text renders at ≥ 11 px in every reviewed window.
- Mocks use verified formats and carry the "simulation" badge. Sources go in `sources` and appear in the Sources panel, off the slide.

**Language and theme**
- Every word the learner reads is a text with one entry per language, read with `t()`; numbers go through `n()`. What must stay identical (a product name, a command) is declared `{ same: '…' }`.
- Colours come from tokens, each written as a light/dark pair. The drawing is the same markup in both themes.
- Language and theme belong to the viewer: changing them keeps the screen, the step, the answers and the playback.

**Execution**
- Same slide, step, time, inputs and language give the same frame, in any order. Scene time comes only from the player, and randomness is seeded.
- The model determines text, colours, states and feedback, so the sentence and the drawing always agree.
- Every interaction has a consequence and causal feedback. A wrong answer gets the reason why.
- At least one practice asks on the drawing of the mechanism, with a new case: the learner predicts, then the drawing plays what happens.
- Real data, mocks, reconstructions and illustrative values are labelled as what they are.

## Commands

```bash
node $SKILL/scripts/check_env.mjs --channel chrome
node $SKILL/scripts/review.mjs $WORK/source/lesson.html --work $WORK --channel chrome                    # a whole round
node $SKILL/scripts/review.mjs $WORK/source/lesson.html --work $WORK --channel chrome --slides mechanism  # one screen
```

`review.mjs` writes the packed lesson to `$WORK/out/lesson.html` and the boards to `$WORK/qa`. A whole round takes about half a minute, one screen a few seconds. Without `--channel`, the scripts use Playwright's Chromium. Report a failure as a failure, and call an inspection visual only when you looked at the images.

**PDF handout** (on request, or when the lesson will be printed): `node $SKILL/scripts/pdf.mjs $WORK/out/lesson.html --out $WORK/out/lesson-en.pdf --lang en --channel chrome`. One file per language: cover, one page per screen, practices without answers, answer key and sources at the end. Look at some pages before delivering.

**Video** (only on request): `node $SKILL/scripts/video.mjs $WORK/out/lesson.html --out $WORK/video --lang en --channel chrome` records the lesson being used, in four native formats. `--formats` picks some of them; `--hold` and `--read` set the pauses. Needs ffmpeg. Watch one frame of each format before delivering.

## Adding a language to an existing lesson

Add the tag to `langs`, fill the glossary column, and write the new entry of every text. The player refuses to start and names the first missing text, so repeat until it opens. Then run `review.mjs` and read the boards in the new language. A language other than Portuguese, English or Spanish also needs the player's own labels, passed in `ui` ([runtime](references/07-runtime-html.md)).

## Done

Finish when gates G1–G5 passed, the last whole round of `review.mjs` reports no problems, you looked at its boards, and the final HTML was opened and used. If a check could not be done, say which.

The final reply says where the lesson is, how to navigate in one line ("Continue or →; language and theme at the top right"), where the PDF or video is if requested, any limitation that matters, and the one next lesson the topic leads to, if there is one.

When editing this skill, run `npm test` in `$SKILL` and look at the examples you touched. Generated files go in `work/`, which git ignores.
