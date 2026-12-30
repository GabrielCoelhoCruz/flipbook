# Quality: rubric, gates and typical model failures

This guide exists so that quality does not depend on the model producing the lesson. It turns “did it come out well?” into questions with observable answers, defines when going ahead is forbidden and lists the failures language models commit most often, with the countermeasure for each.

## 1. Rubric (score 1–5 per dimension)

Score by looking at the boards and the script, not at the intention. **Every dimension needs 4 or more to deliver.** Write down only the dimensions below 4, each with what to change; they join the list of fixes of the round.

| Dimension | 1 | 3 | 5 |
|---|---|---|---|
| **Arc** | List of topics | Has a mechanism, but no hook, proof or closing | The 8 movements of the [arc](10-lesson-arc.md) present, in order, with a single case |
| **Single case** | The example changes on every screen | One main case with detours | The same case, with the same names and numbers, from hook to closing; the practice changes the case on purpose |
| **Clarity per screen** | Several ideas per screen | One idea, but it takes a lot of reading | In 3 s you can say the idea; one focus at a time |
| **Text** | Text scattered in many styles, footers, citations | Tidy, but generic or repeated | Concrete, causal sentences; a deeper block only when it helps; one typographic voice ([writing](11-writing.md)) |
| **Visual calm** | Many text sizes, colours and places; a sentence above and below | Scale respected, but the odd loose element or a label that repeats the sentence | At most 4 size steps, few colours with a role, **one voice per step**, labels of 1–3 words attached to the objects |
| **Terms** | Undefined jargon | Defined, but in bulk | One term per step, with a drawing, before use; stable name |
| **Mechanism** | Static drawing with a play button | Movement without a clear cause | One causal event per step, counter or state, visible trail |
| **Real proof** | None | Generic or unverified mock | A tool, data or primary source reproduces the mechanism, in a verified format |
| **Practice** | None, or rote | Question with “right/wrong” feedback | New context, plausible distractors, feedback that names the error; varied types |
| **Visual** | Misaligned, small, empty; a real thing shown as boxes with names (maximum score 2) | Clean but pale or with holes | With the labels hidden, the thing is still recognisable; the drawing fills the scene, sharp hierarchy, palette with roles, looks like a finished product |
| **Movement** | None, decorative, or fading generic boxes (maximum score 2) | Works but does not show the subject's real object (3) | The real thing, with its name, travels between named parts and changes the state; with the sentence covered, the movement still tells what happened; calm entrances, focus followed, stops at the end ([motion §0](05-motion.md)) |
| **Phone** | Unreadable | Readable with scrolling and cuts | Recomposed, readable, no scrolling to see the essentials |
| **Honesty** | Simulation as real, incoherent numbers | Labelled but with incoherences | Everything labelled, coherent numbers, simplifications stated where they matter |

## 2. Gates

A gate is a point where you **stop and check** before going on. Do not skip gates, even in a hurry or full of confidence.

| Gate | When | Artifact | Passes when |
|---|---|---|---|
| **G1 Brief** | Before the script | `brief.md` (form in `templates/brief.md`) | The 7 decisions of the [arc](10-lesson-arc.md#1-the-seven-decisions-that-come-before-any-screen) are filled in with concrete examples; results of the case computed; the depth is the smallest that answers the request |
| **G2 Script** | Before code | `script.md` (form in `templates/script.md`) | The read-aloud test passes; terms have a defining screen; kinds alternate; each movement of the arc mapped; no sentence over budget |
| **G3 First drawing** | The drawing and one mechanism screen are written | boards of that screen (`review.mjs --slides`) | With the labels hidden, the thing and what it is doing are recognisable; type, palette and drawing already look like a product. Fix it here, before multiplying it |
| **G4 Storyboard** | Complete lesson | every board `review.mjs` lists | [Experience](00-learner-experience.md) checklist “yes” on every screen; rubric ≥ 4 |
| **G5 Delivery** | Before replying | last `review.mjs` of the whole lesson | No problems; its boards looked at; final HTML opened |

If a gate fails, go back to the artifact that caused the failure (often the script); do not just patch the screen.

## 3. Typical model failures and countermeasures

| Failure | How it shows | Countermeasure |
|---|---|---|
| **Encyclopedia** | Screens that define and list instead of showing | Each screen needs an action verb in the drawing (something happens) or to be an `explain` of a single term |
| **Premature abstraction** | Starts with the formal definition | Hook in daily life + reveal in a mock before any definition |
| **Swapped examples** | A different example per screen | Single case in the brief; consult it while writing each screen |
| **Inflated text** | Empty sentences, adjectives, “very important” | Rewrite with [writing](11-writing.md); more text only if it explains more |
| **Typographic clutter** | Each label in a different size, several text colours, loose sentences over the drawing | 4-step scale; colours with a role; one text region; the capture reports `TYPE_SIZES`/`TEXT_COLORS` |
| **Cascading jargon** | Three new terms in one sentence | One term per step; list of terms in the script with the defining screen |
| **Drawing of boxes** | A thing with a shape appears as rectangles with names (“Microphone”, “Speaker”, “Ear”) | Draw the thing cut open ([visual direction §6](04-visual-direction.md#6-objects-and-physical-mechanisms)). For what has no shape: fixed cast, one event per step, each arrow with a declared meaning |
| **Decorative movement** | Everything slides in, nothing explains | Motion only for cause → effect; discreet entrances |
| **Invented mock** | Plausible but wrong command output | Verify in the documentation or run it; record it in `sources.json` |
| **Incoherent numbers** | One value on a screen, another on the next | Values in the case object (`const CASE = {…}`); text derives from the model |
| **Practice too easy** | The question repeats a screen's sentence | New context; distractors that represent real errors |
| **Generic feedback** | “Correct!” / “Try again” | Feedback goes through the chain again with numbers and names the error |
| **Word-for-word translation** | Sentences that only make sense to someone reading the original; the same term with two names | Glossary before the script; [writing §11](11-writing.md#11-translation); read each language's voices on their own |
| **Forgotten dark theme** | Fixed colour in the SVG, text that vanishes in the dark theme | Tokens only, in light/dark pairs; dark storyboard; `check.mjs` reports `LOW_CONTRAST` |
| **Forgetting the phone** | Wide drawing shrunk | `narrow` version or tight viewBox; storyboard at 390×844 |
| **Stopping early** | Delivers because the machine found no problems | Rubric ≥ 4 in everything, judged on the boards |
| **Misleading drawing** | A part drawn as something else (protein as virus, packet as file) | Faithful representation rule in [visual direction](04-visual-direction.md); the self-critique's specialist looks only at the drawing |
| **Disconnected mechanism** | Parts that should move together appear loose (piston without a rod, gear without contact) | “Objects and physical mechanisms” section of [visual direction](04-visual-direction.md); draw from a technical diagram |
| **Sparse composition** | Small drawing in a corner, number on the other side, empty middle | Labels and numbers next to the part; larger drawing; the capture reports `SCENE_SPARSE` |
| **Generalising the case** | “A 1.0 engine has four cylinders” | Speak of the case with “this/here”; a general rule only with a source ([writing](11-writing.md#8-case-and-rule)) |
| **Weak real proof** | “Illustrative” mock without any real product, data or document | Table of real proof by subject in the [arc](10-lesson-arc.md#7-what-counts-as-real-proof) |
| **Reporting without looking** | “Visual review complete” without opening images | Cite in the report what you saw and fixed in each cycle |

## 4. Self-critique in three roles

Look at the boards of a round once in each role, and put the findings in the same list as the machine's problems:

1. **The beginner learner:** “Do I know what to look at? Do I understand every word? Do I know what to do now? Do I want to continue?”
2. **The subject specialist:** “Is anything wrong or misleading? Does the simplification hide something that changes the conclusion? Is the mock faithful?”
3. **The art director:** “Does this look like a finished product? Are there holes, misalignments, small texts, colours without a role, two focuses at the same time?”

Fix the whole list in one edit, then run the next round.

## 5. Stopping rule

Deliver only when:

- G1–G5 passed;
- every dimension of the rubric scores ≥ 4;
- the last round, of the whole lesson, produced no relevant finding;
- you can point, on the storyboard, at where each movement of the arc is.

If something cannot be done (no access to a tool, source unavailable), say exactly what, and which dimension stayed below 4.
