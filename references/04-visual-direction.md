# Visual direction, composition and readability

Read [learner experience](00-learner-experience.md) first: text budget, screen kinds and composition come from there. This guide is about how to draw.

## 1. The stage

The player gives every screen a fixed hierarchy:

```text
Lesson   progress (segments)      PT EN ES   theme   Sources
KICKER · Screen title
┌──────────────────────── scene ───────────────────────┐
│  one block: drawing, mock, large sentence or question │
└──────────────────────────────────────────────────────┘
[screen controls, if any]
← Back   This step's sentence ………………………   ↺   [ Continue → ]
```

Do not add regions. Do not put a paragraph between the title and the scene. Do not put buttons inside the scene.

## 2. Visual thesis and tokens

Choose a short thesis for the subject: which instrument helps to see it? Sheets of paper for a database; containers for quantities; a map for history; a circuit for electronics. It guides shapes and one attention colour.

Redefine only the base tone in the lesson's `:root`, always as a light/dark pair:

```css
:root { --accent: light-dark(#0f766e, #5fd4c8) }
```

- `--accent`: the subject colour (main entities).
- `--warm`: attention (what is happening now). Use it on one element at a time.
- `--good` / `--bad`: feedback. Never for categories.
- `--bg`, `--surface`, `--ink`, `--muted`, `--line`: neutrals, already tuned in both themes.

From each base tone, `-soft` (tinted background) and `-ink` (text readable on `--surface` or `-soft`) are derived automatically. **The base tone is for shapes; text uses `--ink`, `--muted` or an `-ink`.** Pure amber in text on white has a contrast of 2.1:1, and the minimum is 4.5:1 (3:1 for large text).

For the dark half of the pair, keep the hue and lighten the tone until it stands out from `--surface`. One theme is not the other inverted: look at a storyboard in each. In the lesson's SVG and CSS, always write `var(--…)`; a fixed colour is only valid when the real thing has that colour in both themes. `render` does not know the theme, and `check.mjs` reports `THEME_IN_MARKUP` if the drawing changes with it.

Two content colours and one attention colour are enough. State is also told by text or shape, not only by colour.

Fonts: the player ships Inter for all text and Excalifont for the lettering of hand-drawn drawings (Latin, OFL licence, in `templates/fonts/`). The packer embeds the ones the lesson links. Another font goes in the same way, as a local file.

## 3. Scene blocks (kit.js)

| Block | Use | Rule |
|---|---|---|
| `diagram(svg, {w,h})` | A drawn mechanism | `w×h` = box of the content, no empty margins |
| `diagram(…, {view, camera:true})` | A drawing larger than the screen | Frame the focus; mark `data-qa-focal` |
| `split({say, sub, read, visual})` | A term or idea + drawing | `say` ≤ 1 sentence; `sub` short; `read` deeper block of up to ~5 lines |
| `hero({big, say, sub})` | A number or statement | For turning points and conclusions |
| `terminal(…)` / `app(…)` | Mock of the real situation | Verified format; simulation badge |
| `quiz({...})` | Practice | Feedback per option; `visual` asks the question [on the drawing](10-lesson-arc.md#5-anatomy-of-a-good-practice) |
| `cards(items, time)` | Summary | 2–4 cards, ≤ 12 words each |
| `part({ d, glow, tone, fill, qa })` | A piece of a real thing, with its own outline | `d` is an SVG path. In pencil until `glow` says it acts. See [§6](#6-objects-and-physical-mechanisms) |
| `label({ x, y, text, sub, to, anchor })` | The name of a piece, beside it | `to` is a point on the piece: a thin line goes there |
| `node`, `edge`, `packet`, `queue` | Named boxes and what travels between them | For what has no shape: a server, a stage, an idea. See [motion §0](05-motion.md) |
| `path`, `rect`, `circle`, `line` | Any other shape, in the look of the lesson | `{ fill, stroke, width, dash, opacity, shade }`. `path` takes `d` as an SVG path or as the points of a curve (`[{x, y}, …]`: a wave, a graph); `path` and `line` draw themselves as `p` goes 0→1 |

### Two looks

| Look | In the lesson | Use |
|---|---|---|
| **Hand-drawn** (default) | `const K = LessonKit.hand`, and `hand.css` linked after `player.css` | Things, machines, bodies, flows, ideas: a sketch on a whiteboard |
| **Clean** | `const K = LessonKit`, without `hand.css` | The learner measures the drawing (a map, geometry, a chart to be read), or the user asks for it |

Both take the same calls, so changing the look changes those two lines. It is a choice of taste: nothing shows that it helps or hurts learning, so choose one per lesson and keep it on every screen.

With the hand-drawn look:

- Draw your own shapes with `K.path`, `K.rect`, `K.circle` and `K.line`. A raw `<rect>` beside them looks like a mistake. Small filled dots (air, electrons, coins) can be raw circles.
- Idle parts stay in pencil (`--muted`). Colour and hatching (`shade: 1`) belong to the part that acts now, or to the quantity being shown.
- Small text over hatching uses `--ink`; `--muted` gets lost there. `node` already does it.
- Two equal shapes side by side take a different `seed`, so that they do not look stamped. Never compute `seed` from time or position: the lines would tremble.
- Mocks, questions, sentences and cards keep the clean look. A mock has to resemble the real tool.
- The lettering has one weight and no arrows (→, ↓, ≥). Draw an arrow with `edge`; show rank by size, not by bold.

## 4. Derived geometry

- Draw in the content's own coordinates: if the drawing has two 220 columns, the viewBox is ~620 wide, not 1200.
- Derive positions from named constants (`LX(i)`, `LEVEL_Y`); no loose numbers scattered around.
- Sizes in the viewBox: choose **one** size for labels and **one** for inner values and titles, and keep them through the whole lesson (the capture reports `TYPE_SIZES` above 4 sizes per screen). Below 11 px as rendered the checker reports `TEXT_TOO_SMALL`. Work it out before drawing: rendered size = font-size × space ÷ viewBox, on the tighter side. The kit's small texts (19) need a viewBox up to about **560 wide on a phone** and **560 tall on a laptop**; in a split screen, where the drawing gets half the width, up to 900 wide.
- To show part of a drawing, crop it with the viewBox. Text inside a `<g transform="scale(…)">` shrinks with it, so labels go outside any scaled group.
- On a phone the scene shrinks to ~350 px. A viewBox fitted to the content is usually enough. If it is not, recompose: pass `narrow: { body, w, h }` to `LessonKit.diagram` with a vertical version of the same drawing, computed from the same state (CSS shows one or the other; `render` does not depend on the viewport). Make the `narrow` version whenever essential labels render below ~14 px on a phone (the capture's hard limit is 11 px, but 12–13 px is already tiring). Draw it with a ratio close to 4:5 to 1:1 (that is the useful space of the scene on a phone): stack it or lay it diagonally; a strip that is too tall stretches the page. A camera also solves wide drawings. `scroll: true` is the last resort.
- SVG text must fit in the viewBox (the capture reports `TEXT_CLIPPED`) and in its box (`LABEL_OVERFLOW`, on rectangles with `data-qa-box`; `node` and `packet` already mark theirs). Reserve room for the longest word across all scenarios **and languages**: Spanish and Portuguese usually run 15–30% longer than English.

## 5. Composition

- **One block per scene.** The drawing and its labels form a central group; do not spread parts over the corners.
- **No holes.** In the final state of each screen the content takes at least ~40% of the scene (mocks ~25%); below that the checker reports `SCENE_SPARSE` and says which side has room. Intermediate steps may start with little. If there is empty space, enlarge the drawing, bring labels and numbers closer, move the camera in or change the block.
- **Labels next to the thing.** A label sits less than ~1 line height from the object; never in a separate legend.
- **Numbers that change:** tabular figures, reserved width, unit always visible.
- **Fixed scales** when the goal is to compare; if the scale changes, animate it and say so.

## 6. Objects and physical mechanisms

When the learner could see the thing by opening it up, or by looking closer (a machine, an organ, a cell, a volcano, a wave), draw that thing. The drawing **is** the explanation, and a box with its name in it explains nothing. `examples/object.html` is the model: a bicycle pump cut open.

**The test: hide the labels. The thing is still recognisable, and so is what it is doing.**

How to draw one:

1. **Look first.** Find how the thing is built: which pieces, where each one touches the next, which are hollow. Write it in the brief, with the source.
2. **Cut it open** where the action is, and draw only the pieces that take part (3 to 7). Around the cut, keep the outline people know the thing by: the spout and handle of a tap around its valve, the petals of a flower around its ovary. Leave out screws, brands and decoration.
3. **One outline per piece**, `K.part({ d, qa })`, from the back to the front. A wall is a closed shape with thickness; its inside stays empty for what moves there. Straight lines and a few curves (`C`, `Q`, `A`) are enough. **A rectangle is only for a piece that is rectangular**, such as a chip or a plank. Bodies, plants, ground, liquids and moulded parts have an outline of their own, and that includes whatever the thing touches or acts on: a rectangle called "Hand" is a box with a name in it. Two pieces that are rigidly joined are one outline.
4. **Sketch, look, correct.** Put the outlines on the screen at rest, in one edit, with coordinates rounded to tens, and run `review.mjs --slides` on that screen: it takes seconds. Shapes are judged by eye, so move points because of what the picture shows. Two or three looks settle a drawing that would take minutes to work out in advance.
5. **One number moves everything.** The position of the handle, the angle of the crank or the phase of the wave gives every piece, count and reading.
6. **What flows is drawn too:** dots for air, water, blood or charge, crowded where there is more of it; a sampled curve for sound, voltage or a heartbeat.
7. **Name the pieces** with `K.label`, in the free space around the drawing. The numbers go beside what they measure.

A lesson keeps the same drawing from screen to screen: write it as one function of the state (`pump(layout, { u, open })`), and let the vocabulary, the mechanism and the practice call it.

- **Parts that move together appear connected.** Piston, connecting rod and crankshaft; gears that touch; valve and cam. If the learner does not see the connection, they do not see the cause.
- **Plausible proportions.** Consult a technical diagram or photo (record it in `sources`) and simplify from it, not from memory.
- **A cutaway when the inside matters.** Show the object in section, with the wall as an outline and the content (gas, liquid, mixture) in a fill colour.
- **Movement faithful to the mechanism.** If A rotates and B goes up and down, animate both from the same parameter (angle, time), with the right kinematics or a declared approximation.
- **Labels and numbers beside the part they measure**, never on the other side of the scene.
- **State by colour and shape:** open/closed, full/empty, hot/cold; keep the convention on every screen.
- **Faithful representation:** the drawing of one thing cannot look like another. A virus protein is not drawn as a whole virus; a network packet is not drawn as the file; a cell is not a generic circle identical to its nucleus. Ask: “will a learner who only looks at the drawing conclude something false?”. If so, redraw it or label the difference in the drawing itself.

## 7. Diagrams

Choose the kind by the idea the learner has to take away:

| The idea | Draw | Watch out for |
|---|---|---|
| Where something travels and what changes on the way | Flow: named parts, edges, one packet | One event per step |
| Who says what to whom, and in which order | Sequence: one column per party, time going down | Three parties at most on a phone |
| One thing that changes condition | States: one box per condition, one arrow per allowed change | Name the event on the arrow; light only the current state |
| What belongs to or contains what | Tree, or boxes inside boxes | Light the path being followed, dim the rest |
| When, for how long, what overlaps | Timeline with a real scale | Time order is not cause |
| How much | Containers or bars with a fixed scale | Start at zero |
| How a thing with a shape works | The thing itself, cut open ([§6](#6-objects-and-physical-mechanisms)) | Movement from one shared number; boxes would hide the answer |

If two rows fit, use two screens. If none fits, a sentence or a mock probably explains it better than a diagram.

- A box stands for something that has no shape to draw. It holds a name, not a sentence.
- Edges have a defined meaning (data, control, time). Highlight only the edge in use.
- Define new symbols on first appearance, in the drawing itself.
- A timeline or an arrow does not imply cause; label it.

## 8. Mocks and images

- A mock should look like the real thing in proportion, typography (mono for terminal) and hierarchy, without copying a registered brand.
- Real images only when they are evidence or help recognise the object; never decoration.
- Screenshots: crop, enlarge the region that matters and keep an indication of origin in the Sources panel.

## 9. Intermediate states

The layout has to work in every frame, not only at the end:

- New text enters when the region is already free.
- Nothing crosses a label the learner is reading.
- An object does not leave the frame during an arc or a camera movement.
- The height of the blocks does not change when the step's sentence changes.

## 10. Accessibility

The player takes care of: controls with a name and visible focus, keyboard, reading the step's voice when it rests, and reduced motion (it jumps to the final state without hiding information). You take care of the drawing: it carries the screen's name by default; when the title does not say what is seen, pass `label` to `LessonKit.diagram`.

## 11. Instrumentation for review

```html
<text data-qa-text="value-A">…</text>            <!-- essential text -->
<g data-qa-focal="token">…</g>                   <!-- must stay in the camera frame -->
<svg data-qa-camera="follows the search">…</svg> <!-- intentional crop (the kit marks it) -->
<div data-qa-scroll="reason">…</div>             <!-- region that scrolls on purpose -->
<rect data-qa-box …/>                            <!-- box the label may not exceed -->
<text data-qa-allow-overlap="keys in transit">…</text>
<pre translate="no">…</pre>                      <!-- tool output: identical in every language -->
```

Use exceptions with a local reason. Never mark the whole scene to silence the check.
