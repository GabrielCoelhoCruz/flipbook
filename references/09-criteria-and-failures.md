# Quality criteria and failures that require repair

## Use observable evidence

Judge the lesson by what the learner can observe and do. The number of files, lines, slides or animations does not prove quality. The modules exist to guide decisions and make the work reproducible.

## Learner experience

Real failures that failed a lesson of this skill:

- A paragraph of context above every scene and a footer “Source: PostgreSQL 17, §64.1.4” on every screen.
- Five player buttons (Play, Pause, Restart, Step ←/→) and the learner not knowing what to press.
- “Leaves” used before any explanation of what a leaf is.
- Text in six sizes and four colours scattered over the screen; a drawing taking a third of the scene; holes of empty space. (Long text, on its own, is not a defect: a well-composed deeper paragraph is welcome.)
- A generic document look, with no mock of the real world.

Repair: a sentence · image · kind script; one sentence per step; the term before its use; a mock of the real case; the guided player; a storyboard reviewed with the experience checklist.

## Didactics

A lesson is ready in this dimension when:

- The central objective has a criterion of application or explanation.
- The prerequisites appear before they are needed.
- The example has coherent inputs, results and hypotheses.
- There is a consequence the learner can predict or experiment with.
- The feedback explains the causal relation.
- The chosen depth is met by mechanisms and decisions, not only lists.
- The final application uses the content taught without introducing hidden requirements.

Acceptance failure: the learner goes through 26 slides of definitions and still cannot explain a single case from beginning to end.

Repair: choose a central case, demonstrate the mechanism and remove topics that do not contribute to the chosen outcome.

## Sources and operation

A software demonstration has to distinguish the verified procedure from a simulation. The learner must know which version they are looking at and how to check the result.

Acceptance failures:

- An invented screenshot presented as real.
- A demonstrated button that does not exist in the version consulted.
- Code with an import from another version and no warning.
- Parsed syntax presented as an executed integration.
- A whole unreadable UI with no useful way to enlarge it.

Repair: replace the evidence, identify the reconstruction and test or delimit the code.

## Motion

A transition has to show some relation: state change, transformation, displacement, structure or comparison. The identity of the elements stays understandable.

Acceptance failures:

- The play button only changes a step number over a static table.
- A “running” box becomes active before its conditions are satisfied.
- An arrow suggests physical transport when there is only a metadata update.
- A counter and its geometry use different results.
- The text says “complete” during the initial transition.
- The object crosses the label the learner has to read.

Repair: specify the model, events and properties; then rebuild the transition with explicit timing.

## Composition and reading

The screen has to work at the endpoints and between them. The eye must find a clear reading order.

Acceptance failures:

- Essential text becomes tiny in order to fit.
- Code or a diagram creates horizontal overflow of the page.
- An element is cut by a region with overflow hidden.
- Two titles fight for the same space in the middle of the swap.
- A caption varies in height and shifts the controls on every frame.
- The mobile version is just the wide composition shrunk until it cannot be read.
- An SVG label ends outside the viewBox and appears cut, with no overflow on the page.
- On the desktop, the learner has to scroll the page to find Continue.

Repair: recompose the layout, split content and reserve stable regions. Do not use more effects to hide a space problem.

## Interaction and player

The controls have to match the name of the action. The reduced-motion preference preserves information and the reach of navigation.

Acceptance failures:

- Continue plays all the remaining steps at once.
- The end of an animation changes screen without the learner asking.
- Arrow keys navigate while the learner is editing an answer.
- A practice lets the learner advance without an answer, or shows only “wrong”.
- Typing loses focus because the field was rebuilt.
- Replay (↺) or Back keeps colours or labels from another step.
- Direct seek and sequential playback generate different states.
- A wrong answer gets only “error”, without an explanation.

Repair: separate player, state and render; test the concrete sequence that failed.

## Review and evidence

The evidence package must correspond to the delivered file. The inspection has to cover more than the final state.

Acceptance failures:

- A single final screenshot for an animated scene.
- Captures at approximate moments with sleeps.
- A report from an earlier version of the HTML.
- A global exception that turns off the overlap checks.
- “Passed the visual review” written by a script with no record of inspection.
- Error scenarios never captured.
- The example is validated and that is presented as validation of every future lesson.

Repair: recapture by seek, record the hash, inspect frames and document the specific findings.

## Decision process

For each defect, record:

```text
where: slide / step / scenario / viewport / time
observation: what appears wrong
impact: which interpretation or action is compromised
probable cause: model, script, layout, motion, player or evidence
repair: concrete change
verification: which capture or test proves the result
```

Prioritise defects that change understanding, prevent operation or compromise the evidence. Visual polish must not delay a factual correction.

## What may remain as an explicit limitation

A lesson may contain a reference example not executed in a real product, as long as this is identified and the content does not depend on a claim of execution. A reconstruction may simplify the UI, as long as the simplification and the reference version are clear.

These limitations do not allow inventing an operation or delivering a broken control. If the verification the objective itself needs is unavailable, adjust the scope and say what was left without proof.

## Ready to deliver

The final decision combines:

1. Content and sequence checked.
2. Examples and exercises with coherent results.
3. Scenes captured and inspected.
4. Relevant problems repaired and recaptured.
5. Player and final file tested.
6. Evidence that corresponds to the final version.

Do not turn this decision into an arbitrary numeric score. Describe the result and any material limitation precisely.
