# Motion recipes to explain mechanisms

Use these recipes as construction decisions. Adapt the geometry to the subject; do not turn every lesson into a set of connected nodes. The pure functions are in `templates/motion.js`.

## 1. An entity travelling a path

**Good for:** following a message, an object, a processing step or a route.

**Plan:** origin, destination, identity, meaning of the edge, instant of delivery and consequence.

```js
const p = M.segment(time, 0.3, 1.7, M.easeInOutCubic);
const pos = M.cubic(P0, P1, P2, P3, p);
const delivered = time >= 1.7;
```

Draw the context first. Highlight the origin before moving. Keep the token recognisable along the trajectory. Update the destination only at the defined instant of delivery.

**Review:** 0.3 s; halfway; 1.7 s minus one frame; 1.7 s; return to the start. The destination cannot be complete while the token is still halfway.

**Avoid:** confusing a control message with the whole file; physically uniform speed when the curve is not parametrised by length.

## 2. Transferred quantity and conservation

**Good for:** volumes, stock, mass distribution or the budget of a mathematical example.

```js
const moved = amount * M.segment(time, 0.25, 1.45, M.linear);
const left = initial - moved;
const right = moved;
```

Volumes, labels and total derive from these same values. Use a common, stable scale. If the transfer has a loss, model the loss explicitly and show which system is being observed.

**Review:** smallest and largest quantity, limits, rounding, an intermediate value and conservation. `left + right` must obey the model's contract in every frame.

**Avoid:** interpolating the counter with one curve and the volume with another; applying a spring to volumes and producing negative values.

## 3. Dependency and state change

**Good for:** workflows, assembly, prerequisites and conditional states.

Define discrete events first:

```text
A starts: 0.20 s
A completes: 1.30 s
B becomes eligible: 1.30 s
B starts: 1.70 s, if a resource is available
```

Separate eligibility, queue and execution. Highlight the edge when the condition is satisfied, not when you want to fill the screen.

**Review:** frames immediately before and after each event. Text, colour and caption must agree with the state. Include a failure or unavailability variation when relevant.

**Avoid:** moving B or marking it “running” just because A is close to finishing.

## 4. Expansion to reveal structure

**Good for:** layers, the composition of an object, subcomponents of a system and conceptual decomposition.

Define resting positions and expanded positions. Interpolate positions with the same curve to keep the structure readable. Use subtle connectors to preserve belonging.

```js
const p = M.segment(time, 0.2, 2.0, M.easeInOutCubic);
const y = M.lerp(closedY, expandedY, p);
```

Labels only appear when there is room; their positions are derived from the measured entities. Keep at least one fixed reference point.

**Review:** halfway through the expansion, label overlap and containment in the smallest viewport. The whole must fit when fully expanded.

**Avoid:** suggesting physical separation in a purely logical decomposition without labelling that choice.

## 5. Cursor, click and result in the UI

**Good for:** demonstrating an operation in a verified interface.

1. Show the screen and the objective.
2. Highlight the relevant region.
3. Move the cursor to the control in 0.6–1.0 s.
4. Show a short click indicator at the point of arrival.
5. Wait for the verifiable result.
6. Highlight the change and how to check it.

The cursor's position is derived from the control's rectangle or from normalised coordinates of the screenshot. In a reconstruction, use the real DOM control.

**Review:** cursor over the right control, not over an approximate label; click only after arrival; result after the action; correct appearance in zoom and on mobile.

**Avoid:** inventing a real result for a simulated click. Keep the simulation label visible.

## 6. Zoom into a detail

**Good for:** reading a control, a passage of a document or a region of a chart.

Measure the target rectangle and the destination region. Compute the transformation that contains it without cutting what has to be read:

```js
const fit = M.contain(target, destination);
const scale = M.lerp(1, fit.scale, p);
```

Show the whole first, then the detail. Keep an indication of origin or allow a return to the whole. Annotations must follow the target's transformation.

**Review:** the whole target at the endpoint, intermediate limits, sharpness and reading size.

**Avoid:** enlarging a low-resolution image until it fakes detail it does not contain; leaving the learner not knowing where the detail came from.

## 7. Synchronised code and behaviour

**Good for:** explaining an instruction, a declaration or a sequence of operations.

Separate code, scene and explanation into regions. Use stable line IDs or ranges. The model decides the current operation; the highlight follows that operation.

A dependency declared at parse time must not look like immediate execution of the function. Distinguish authoring from runtime when that is part of the subject.

**Review:** line highlighted at the same instant as the effect; the highlight does not cut the text; full code reachable; excerpt identified as partial.

**Avoid:** fast scrolling of code as decoration, or a highlight that runs over lines with no visible consequence.

## 8. Derivation or symbolic transformation

**Good for:** algebra, logic, simplification and change of representation.

Give the terms IDs. Keep the alignment of equality and semantic roles. Show the operation applied to both sides before moving terms.

It is acceptable to cut between two complex expressions if the operation is explained. A pretty morph does not justify a mathematical step.

**Review:** signs, units, domain, zero in denominators and extreme parameters. Do an independent numerical check of one case when possible.

**Avoid:** transforming symbols only because they look alike, hiding an invalid operation.

## 9. Comparing hypotheses

**Good for:** strategies, before/after, alternative explanations or failure behaviour.

Use equal inputs and equal scales. Show the relevant difference at the same point in the process. Let the learner switch while keeping the state comparable, or show two regions at once.

If the learner changes the hypothesis, recompute caption, result and feedback together. Do not leave a conclusion from the previous hypothesis on the screen.

**Review:** defaults, repeated switching, pause in the middle and return to an earlier step.

**Avoid:** comparing different moments or omitting a cost of the favoured alternative.

## 10. A growing queue and a limited resource

**Good for:** capacity, bottleneck, concurrency and service.

Model arrivals, capacity and completion before drawing positions. Preserve the order of items when that order has meaning. Show who is waiting and who occupies the resource.

A visualisation may simplify times, but it must say so. Increasing capacity must change admission according to the model, not just colour more boxes.

**Review:** minimum and maximum capacity, empty queue, full queue and the limit of the external resource.

**Avoid:** claiming a throughput gain from adding workers when another resource is still the limit.

## 11. Terminal or app mock

**Good for:** showing the problem and the solution as the learner finds them (command, output, screen).

```js
const script = [
  [{ type: true, text: 'SELECT * FROM orders WHERE id = 42;', at: .2 }],
  [{ text: 'Seq Scan on orders', at: .3, cls: 's', hl: .6 }, { text: '  Buffers: shared read=10000', at: .5 }]
];
return { html: LessonKit.terminal(state, time, script, { title: 'psql' }), caption: '…' };
```

One step per reading moment: type, see the answer, see the highlighted detail. Output formats verified; values may be illustrative.

**Review:** typed text complete at the end of the step; highlight on the part the sentence mentions; simulation badge visible.

## 12. A camera that follows the focus

**Good for:** trees, maps and diagrams too large to read whole.

```js
const frame = n => ({ x: clamp(node[n].x - 450, 0, maxX), y: clamp(node[n].y - 200, 0, maxY), w: 900, h: 420 });
const cam = M.camera(frame(previous), frame(current), p);   // interpolated viewBox
return { html: LessonKit.diagram(svg, { view: cam, camera: true }) };
```

Keep the frame's proportion constant. Object and camera use the same curve. Mark the active object and the explanation balloon with `data-qa-focal`.

**Review:** focus inside the frame in every frame; enough context to know where you are; no label cut in half at the centre of the frame.

## Combining recipes

Combine few recipes in one scene. Declare which one is the main one. A zoom can lead to a click; the click can release a flow; the flow produces a change of quantity. If all of them happen together without a path for attention, split into steps.

Before implementing a combination, write a table with time, entity, property and meaning. Then capture the overlaps of events. That boundary is where labels, states and conclusions usually contradict each other.


## Recipes for real things (kit: part, path, label)

Model in `examples/object.html`. `u` is the one number that moves everything.

```js
// A wall in section, open at the top: a closed outline with thickness. The inside stays free.
K.part({ d: `M0 0 V200 H120 V0 H108 V188 H12 V0 Z`, fill: 'var(--line)', qa: 'wall' })
// A piston, its rod and its handle are rigid, so they are one outline.
K.part({ d: `M14 ${y} H106 V${y + 22} H14 Z`, glow: pushing, tone: 'warm', qa: 'piston' })
// A piece that turns: rotate the group; the outline does not change.
`<g transform="rotate(${angle} ${cx} ${cy})">${K.part({ d: gear, qa: 'gear' })}</g>`
// A wave that travels: a sampled curve. Two waves add up by adding their heights.
const wave = (height, phase) => Array.from({ length: 81 }, (_, i) => ({ x: i * 5, y: 100 - height * Math.sin(i / 8 - phase) }));
K.path({ d: wave(30, time * 4), stroke: 'var(--accent)', width: 3 })
// What fills a space: dots on fixed relative places, so they crowd when the space shrinks.
dots.map(([rx, ry]) => `<circle cx="${x + rx * w}" cy="${top + ry * (bottom - top)}" r="4.5" fill="var(--accent)"/>`)
```

## Recipes for systems without a shape (kit: node, edge, packet, queue)

Model in `examples/flow.html`. All functions are pure: same state and time, same frame.

```js
const S = (t, a, b) => M.segment(t, a, b, M.linear);   // progress 0→1 from second a to second b
// named parts
K.node({ x, y, w: 180, title: 'API', sub: 'takes and replies', glow: acting ? 1 : 0, tone: 'accent' })
K.node({ x, y, w: 180, title: 'Queue', sub: n ? `${n} orders` : 'empty', tone: 'warm' })
// a connection that draws itself and, once complete, shows the direction of the flow
K.edge({ from, to, p: S(t, .1, .9), bend: 0, flow: t, label: 'POST /orders' })
// the thing that travels, with its real content; it stops before covering the part's name
K.packet({ from: a, to: b, p: S(t, .15, 1.1), label: '#42', tone: 'warm' })
// a buffer that fills one item at a time (a fractional filled grows the last one)
K.queue({ x, y, slots: 6, filled: 2.4, label: 'queue' })
```

Recipes:
- **Request → response**: `edge` draws the way there, `packet` travels, the destination part lights up when `p ≥ 1`, a green `packet` comes back with the status code.
- **Queue**: the packet arrives, `queue.filled` goes up by 1; the worker lights up and `filled` goes down; the counter in the `node` follows.
- **Fan-out**: one `packet` per destination, leaving at the same instant (`stagger` of 80 ms), each on its own `edge`.
- **Layers** (cache, gateway): the packet goes through a `node` that lights up and changes its label (“miss” → “hit”) before moving on.
- **Data that is transformed**: the `packet` changes label and colour as it goes through a part (order → result).
- Edge captions sit below the line; the packet passes over the line, never over labels.
