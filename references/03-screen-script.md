# Script: from the learning question to the scene

## Script: sentence · image · kind

Before any code, write `work/script.md` as a table, one row per step:

```text
| screen | kind    | step    | step voice (up to 30 words)                   | what appears / changes                   |
| 2      | mock    | type    | An ordinary query: find order 42.             | terminal types the SELECT                |
| 2      | mock    | plan    | “Seq Scan”: it read the whole table.          | EXPLAIN; highlight Seq Scan and Buffers  |
| 3      | explain | one     | Rows live together, in pages.                 | a page fills with rows                   |
```

Read only the sentence column, top to bottom: it has to tell the lesson by itself, without undefined terms and without repeating the title. Then read only the image column: each row must show something different. Fix the script before drawing; it is the cheapest repair.

## The unit of authorship

A screen holds one unit of reasoning. The scene is the demonstration of that unit. A step is a stopping point: each Continue shows one step and stops.

The number of steps comes from the mechanism. A before/after may need two; a negotiation between five agents may need many. The included player accepts varying amounts.

Do not confuse slide, chapter, state and frame. A frame is the image at one instant. A frame should not carry a new topic just because there is time available.

## Full scene sheet

Record before implementing:

```text
id, kind and kicker
question the scene answers
observable result
prerequisites already available
entities with persistent IDs
inputs and defaults
model that computes the result
initial, intermediate and final states
named steps and the duration of each transition
step voice for each step (up to 30 words) and, if any, the deeper block (up to ~5 lines)
movements and their meaning
interaction and possible hypotheses
feedback and explanation
limits of the representation
sources (ids in `sources`, never in the scene)
states and scenarios the review must capture
```

The script is an internal artifact. Its function is to prevent improvisation during animation, not to create administrative work for the learner.

## Beat sheet example

Situation: transfer a quantity between two containers without loss.

| Step | What stays | What changes | What the learner should notice |
|---|---|---|---|
| Initial | Two containers and scale | Nothing was transferred | The initial total is 20 |
| Transfer | Identity of the containers | A loses what B gains | The changes are simultaneous |
| Result | Scale and total | A and B have new values | The total is still 20 |

The transfer transition can have:

```text
0.00–0.25 s: highlight the outflow of A
0.25–1.45 s: transfer; volumes and numbers change together
1.45–1.80 s: highlight the conserved total
after 1.80 s: the final state stays until the learner acts
```

The times are an authoring choice for this example. Do not apply them mechanically to any lesson.

## Model before caption

Compute the model and derive its representations:

```js
const transferred = requested * progress;
const left = initial - transferred;
const right = transferred;
const total = left + right;
```

Volumes, labels, tables and feedback read these values. A fixed caption “transferred 10” is wrong when the learner changed the input to 5 or paused at 40% of the movement.

For a scene with discrete states, define the moment of change. If a task only becomes eligible when another one completes, do not paint it as running before that moment.

## Five questions before animating

1. What is the cause shown?
2. What is the visible effect?
3. Which entity keeps its identity during the change?
4. Which information must the learner read before continuing?
5. What can they predict or change?

If there is only “a title enters and then boxes enter”, the demonstration of the mechanism is missing.

## Specifying steps

For each step, use a stable identifier and a concrete description:

```js
steps: [
  { id: 'initial', label: '', duration: 0.6 },     // screen entrance, plays on open
  { id: 'transfer', label: '', duration: 1.8 },
  { id: 'check', label: '', duration: 0.6, cta: 'Check' }
]
```

The duration is the transition to that step. `time=duration` is the stopping point. The first step plays when the screen opens; give it a short entrance instead of starting with everything in place. The step's sentence comes from `render` (`caption`), derived from the state.

Reading time must not be confused with transition duration. The result stays still until the learner asks to Continue; there is no continuous playback in the interface.

## Scenes with choices

Record the Cartesian product that matters, without trying to test every possible number:

- Smallest and largest admitted input.
- A typical intermediate value.
- Alternatives that change the causal path.
- The correct answer and a plausible wrong hypothesis.
- Empty input or no result, if allowed.

Example: with a “with loss / no loss” control, the total stops being conserved in the observed system. The caption, equation and conclusion must change with that choice.

Use a scenario file for captures and tests. Do not verify only the pretty default.

## Density and continuity

Before adding another entity, ask whether it serves the scene's objective. If it only serves a later explanation, leave it for the next step or slide.

Keep an identity map: A is still A; blue still represents the same category. An element cannot disappear and reappear with another meaning without warning.

Between slides of the same example, preserve visual anchors. Between distinct subjects, a chapter separation can help, but it does not require an empty screen.

## Code and derivations

Show enough of the code to explain the link between instruction and behaviour. Highlight the lines that are producing the visible change.

For a derivation, keep the alignment of terms that keep the same role. If a term changes sides, show the operation that justifies the move. Do not use morphing to hide an unexplained algebraic change.

For partial code, identify the excerpt and make the full example available. Do not offer a fragment with missing functions as if it could run by itself.

## History, texts and interpretation

The state can be a set of evidence or of information available at a moment. A transition can reveal a document, compare explanations or reorganise a chronology.

Movement does not mean causality by itself. An arrow on a timeline can suggest a causal relation that was not demonstrated. Use labels that distinguish time sequence, association and supported cause.

## Reviewing the script

Read only the final states. Then read the transitions. Both must tell the same explanation.

Check critical points: immediately before and after each discrete change; change of caption; parameter update; opening of feedback; restart; return to an earlier step.

A failure found in the script is cheaper to fix than a whole scene already animated. Resolve contradictions before the visual finish.
