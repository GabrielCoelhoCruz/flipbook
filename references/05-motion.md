# Motion: specifying and building the transitions

## 0. Movement that proves the mechanism (the quality bar)

“Cheap” animation is the kind with no relation to the subject: generic boxes that fade in, a decorative pulse, arrows that appear whole. The learner sees movement and learns nothing from it. This skill's bar: **cover the step's sentence and the movement alone still tells what happened**.

For each step, write before drawing (the script's “what moves” column):

```text
what travels        → the real thing, with its real name (order #42, the database row, the DNS packet)
from where → to where → named parts of the system, with a direction
what changes        → the state the movement causes (counter, “empty → 1 order”, colour, lights on/off)
who acts            → the part that lights up while it acts (glow); the others stay neutral
order               → at most one causal event per step
```

Rules:
- A thing with a shape moves as itself: outlines (`LessonKit.part`) that push, turn, open and fill, all from one number. See `examples/object.html`.
- A system without a shape (software, a process) moves as named boxes (`node`), connections with a direction that draw themselves (`edge`), a travelling thing that carries its real content (`packet`), and queues that fill and empty (`queue`). See `examples/flow.html`.
- Every displacement follows the path of the connection (curve or straight), with ease-in-out, leaving with a small pop and arriving with a pulse; a light trail only while it travels.
- The state changes **because of** the movement: the counter goes up when the packet arrives, not before. Text and drawing derive from the same model.
- Forbidden as a step's only animation: boxes fading in, a pulse without a cause, arrows that appear ready-made, a decorative “glow”. Calm entrances serve to present the parts once, in the first step; after that the steps are causal movement.
- One step, one event. Two events become two steps, each with its own sentence.
- Mark what the eye should follow (`data-qa-focal`) and use a camera when the drawing goes past ~8 parts.
- Review the motion frames at real size and reject any scene that looks like a “slide diagram with a fade”.

## 1. Give the movement a meaning

Before choosing a curve, write what the visual change means. The learner should be able to point at the cause and the consequence in the scene.

| Movement | Possible meaning | Risk of misreading |
|---|---|---|
| Translation | An entity travels a path | Suggesting transport when only a state was communicated |
| Growth | A quantity increases | Changing width and height and exaggerating the perceived volume |
| Connection being drawn | A dependency becomes relevant | Suggesting causality that was not established |
| Expansion of components | Revealing internal structure | Inventing a physical separation of a logical structure |
| Highlight | Directing attention | Looking like a state change when it is only focus |
| Zoom | Inspecting a detail | Losing orientation within the whole |
| Colour change | State or category | Encoding two meanings in the same colour |

The mere appearance of an element can help reading, but it does not replace animating the central mechanism.

## 2. Define the transition's contract

For each transition, record:

```text
previous state
target state
continuous properties
discrete properties
instant of each discrete change
text during the movement
moment of completion
state that will remain after the pause
```

A “running” task is discrete; the position of a token on the edge is continuous. A volume is continuous; the “transfer complete” feedback only appears when the destination has been reached.

When paused at 40%, every element must agree with 40%. Do not use an independent counter to fake progress.

## 3. Local time, events and easing

Use seconds of the step's local time. Normalise each segment:

```js
const u = clamp((time - begin) / (end - begin), 0, 1);
const p = easeInOutCubic(u);
const x = lerp(startX, endX, p);
```

Each segment has explicit limits. Do not derive the position by accumulating differences on each frame: a direct seek would have to repeat the past, and numerical errors would build up.

Choose the curve by the property:

- **Linear:** uniform passage of time, transfer at a constant rate, a physical comparison that requires a constant rate.
- **Ease in/out:** moving a focus or entity between positions with no promise of constant speed.
- **Ease out:** entrance of an annotation that has to settle quickly.
- **Spring:** only for emphasis that tolerates overshoot; never for a negative quantity, a probability outside [0,1] or geometry that would leave the frame.

Do not use easing on a phenomenon whose rate is the content itself without explaining the difference. If you teach constant speed, animating the position with ease-in/out teaches something else.

## 4. Natural movement

The learner should feel calm and continuity:

- Entrances with `M.enter(t, start, 0.5)`: fade + a rise of ~14 px. Groups with `M.stagger` (60–180 ms between items).
- Travel with `easeInOutCubic` in 0.8–1.4 s; the entity keeps its shape and colour along the way.
- Arrival marked with `M.pulse` (a ring or slight growth) or `M.spring` (≤ 4% overshoot, emphasis only).
- The camera (`M.camera`) follows the focus when the drawing is large; move the camera and the object together, with the same curve.
- Mocks: `M.typed` at ~30 characters/s; output lines enter one by one with a short `enter`.
- After the reveal, the step stops. Nothing blinks, spins or repeats in a loop.

## 5. Reference pacing

Start with a calm study pace:

| Event | Initial reference |
|---|---|
| Attention highlight | 0.20–0.35 s |
| Entrance of a short label | 0.35–0.55 s |
| Readable displacement | 0.80–1.60 s |
| Comparison or structural expansion | 1.50–2.50 s |
| Settling after the change | 0.40–0.80 s |

Adjust by distance, density and need for reading. These times are design decisions, not laws of learning.

An entrance of 0.4 s does not give 0.4 s to read a paragraph. The text must remain at the endpoint. If there is continuous playback, add enough hold or leave the paragraph out of the area that will be replaced.

Avoid two large simultaneous movements when the person has to compare their meanings. If simultaneity is the content — for example, conservation of a quantity — preserve it and put the focus on the link.

## 6. Anticipation, action and consequence

A teaching transition usually has:

1. Orientation of the eye to the relevant entity.
2. An action that changes the model.
3. A consequence followed by the labels.
4. A highlight of the relation to be understood.
5. A stable pause for inspection.

Do not force this sequence when it would falsify the phenomenon. In an atomic transaction, showing partial publication as if it were observable can be misleading. Use a preparation state and a swap at the instant of the commit.

## 7. Identity and trajectories

The same entity keeps its ID, label and semantic role. When its shape has to change, preserve recognisable anchors.

A trajectory should avoid text and controls. Use a straight line when it explains the path; use a curve to go around content or represent a documented route. Do not make decorative arcs in every transition.

For a cubic curve:

```js
const point = cubicBezier(P0, P1, P2, P3, p);
```

Parametrising by `p` does not guarantee constant spatial speed. If speed matters, use arc-length sampling or a simple trajectory of known length. The included recipe must not be presented as a physical simulation of constant speed.

## 8. Entrances, exits and text swaps

Compose the text blocks before the animation. Do not add word by word to the DOM if that makes existing words change position.

When one title replaces another in the same region:

```text
0.00–0.20: previous title leaves
0.20–0.25: region is free
0.25–0.65: new title enters
```

In a side-by-side comparison, the two texts can coexist in distinct regions. Unintended spatial overlap is a defect, even if it lasts only two frames.

Numeric annotations need reserved width, units and consistent rounding. The model's exact value stays available even if the display is rounded.

## 9. State, focus and reading time

Visual focus and state are different layers. A blue border for “element in focus” cannot be confused with the colour that means “running”. Show the state in text when necessary.

The step's voice (under the drawing) must follow what is happening. There are three strategies:

- Description of the continuous action: “A transfers quantity to B”.
- Derived text: “4 of 10 units were transferred”.
- Reveal at the end: “Transfer complete” appears only at the endpoint.

Avoid a fixed final text while the geometry still shows the previous state.

## 10. Reduced motion

Use the same states and inputs. Replace the transition with a controlled jump to the endpoint, with the relevant explanation. The step button advances one step, reduced motion included; it cannot advance two because the code applied the preference after navigation.

If a movement communicates essential information that is lost in the jump, offer a sequence of states or an equivalent static comparison.

## 11. Determinism and inspection

The render function receives state and produces an image. The player may use `requestAnimationFrame` to supply the time; the scene may not consult the clock on its own.

Forbid inside render:

- `Date.now()` and network time to decide content.
- `Math.random()` without an explicit seed.
- `setTimeout` to change entities.
- CSS transitions that do not respond to the seek.
- Accumulated increments such as `x += speed`.

Compute the full frame on every call. If you do not rebuild the DOM, explicitly restore every property that can change, including visibility, content, position and classes.

Review instants before and after events, plus the intermediate frames. A perfect endpoint can hide a label that crosses the diagram or a number that jumps. See [capture and review](08-capture-and-review.md).
