/* The drawing kit with both pens, without a browser: the functions return text, so the text is what is tested. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const window = {}, context = vm.createContext({ window });
for (const file of ['motion.js', 'kit.js']) vm.runInContext(readFileSync(new URL(`../templates/${file}`, import.meta.url), 'utf8'), context);
const { LessonKit: clean } = window, { hand } = clean;
let checks = 0;
const check = (value, message) => { assert(value, message); checks++; };
const paths = markup => [...markup.matchAll(/ d="([^"]+)"/g)].map(m => m[1]);

// One word changes the look of a lesson, so both pens must answer the same calls.
check(Object.keys(clean).filter(k => k !== 'hand').join() === Object.keys(hand).join(), 'Both pens offer the same functions');
const at = { from: { x: 0, y: 0 }, to: { x: 300, y: 80 } };
const drawings = {
  node: K => K.node({ x: 10, y: 10, title: 'API', sub: 'replies', value: '3', glow: 1 }), edge: K => K.edge({ ...at, label: 'call', flow: 1 }),
  packet: K => K.packet({ ...at, p: .5, label: '#42' }), queue: K => K.queue({ x: 0, y: 0, filled: 1.5, label: 'waiting' }),
  rect: K => K.rect({ x: 0, y: 0, w: 90, h: 60, stroke: 'red', shade: 1 }), circle: K => K.circle({ cx: 50, cy: 50, r: 40, stroke: 'red' }), line: K => K.line(at),
  path: K => K.path({ d: 'M10 80 C10 10 90 10 90 80 Z', stroke: 'red', fill: 'blue', shade: 1 }), part: K => K.part({ d: 'M0 0 h80 v40 h-80 z', glow: 1 }), label: K => K.label({ x: 0, y: 0, text: 'piston', sub: 'moves', to: { x: 40, y: 60 } })
};
const words = markup => [...markup.matchAll(/>([^<>\s][^<>]*)</g)].map(m => m[1]).join('|');
for (const [name, draw] of Object.entries(drawings)) {
  check(draw(clean) !== draw(hand), `${name}: the pens draw differently`);
  check(words(draw(clean)) === words(draw(hand)), `${name}: the pens write the same words`);
  for (const K of [clean, hand]) check(!/NaN|undefined|Infinity/.test(draw(K)), `${name}: every number is a number`);
}

// A hand-drawn line that changed shape from frame to frame would tremble.
const node = o => hand.node({ x: 10, y: 10, title: 'API', qa: 'api', ...o });
check(paths(node({ glow: 1 })).at(-1) === paths(node({ glow: 0 })).at(-1), 'A box keeps its outline when it lights up');
check(paths(node({ title: 'Banco' }))[0] === paths(node({ title: 'Database' }))[0], 'A box keeps its outline in every language');
const shape = (x, y) => (paths(node({ x, y }))[0].match(/-?[\d.]+/g) || []).map((v, i) => v - (i % 2 ? y : x));
const here = shape(10, 10), there = shape(150, 73);
check(here.length > 40 && here.every((v, i) => Math.abs(v - there[i]) < .11), 'A box keeps its outline while it moves');
check(paths(node({ qa: 'api' }))[0] !== paths(node({ qa: 'queue' }))[0], 'Two boxes are not stamped from the same drawing');
check(paths(hand.line({ ...at, p: .2 })).join() === paths(hand.line({ ...at, p: 1 })).join(), 'A line keeps its shape while it is drawn');
check(paths(hand.packet({ ...at, p: .3, label: 'a' })).join() === paths(hand.packet({ ...at, p: .8, label: 'a' })).join(), 'A packet keeps its outline while it travels');
check(paths(hand.rect({ x: 0, y: 0, w: 90, h: 60, stroke: 'red', seed: 1 })).join() !== paths(hand.rect({ x: 0, y: 0, w: 90, h: 60, stroke: 'red', seed: 2 })).join(), 'Another seed gives another drawing');
// Rising water: the hatching that was already there stays in place (its last lines are cut by the surface).
const water = h => paths(hand.rect({ x: 0, y: 300 - h, w: 60, h, stroke: 'red', shade: 1 }))[0].split('M').filter(Boolean);
const low = water(150), high = water(200);
check(low.slice(5).every(line => high.includes(line)), 'Hatching does not slide when a level changes');

// Only the part that acts is coloured and hatched; the letters on it are not in the pale colour.
check(!node({ glow: 0 }).includes('--accent') && node({ glow: 1 }).includes('--accent'), 'An idle box is in pencil, the acting one in colour');
check(node({ glow: 0, sub: 's' }).includes('fill="var(--muted)"') && !node({ glow: 1, sub: 's' }).includes('fill="var(--muted)"'), 'Small text over hatching uses the full text colour');
check(hand.diagram('').includes('sc-hand') && hand.split({ say: 'x', visual: '' }).includes('sc-hand') && !clean.diagram('').includes('sc-hand'), 'Only the hand pen asks for the hand lettering');

// Real things have outlines of their own: any SVG path, or the points of a curve.
const numbers = d => (d.match(/-?[\d.]+/g) || []).map(Number), far = (a, b) => Math.max(...numbers(a).map((v, i) => Math.abs(v - numbers(b)[i])));
const cup = 'M10 80 C10 10 90 10 90 80 L70 80 Q50 40 30 80 Z', drawn = (d, o = {}) => paths(hand.path({ d, stroke: 'red', ...o }));
check(paths(clean.path({ d: cup, stroke: 'red' }))[0] === cup, 'The clean pen draws the path as it was written');
check(drawn(cup).length === 2 && drawn(cup)[0] !== drawn(cup)[1] && drawn(cup).every(d => far(cup, d) < 4), 'The hand pen draws it twice, close to the original');
check(numbers(drawn('M10 10 h80 v40 h-80 z', { fill: 'blue' })[0]).join() === '10,10,90,10,90,50,10,50', 'Short and relative commands become the same points');
check(numbers(drawn('m10 10 q20 -20 40 0 t40 0 m5 5 l10 0', { fill: 'blue' })[0]).join() === '10,10,30,-10,50,10,70,30,90,10,95,15,105,15', 'A smooth curve and a second piece keep their place');
check(numbers(drawn('M0 50 A50 50 0 0 1 100 50', { fill: 'blue' })[0]).join() === '0,50,50,50,0,0,1,100,50' && /A50.0 50.0 0 0 1/.test(drawn('M0 50 A50 50 0 0 1 100 50')[0]), 'An arc keeps its radii and flags');
for (const bad of ['', 'M10', 'M10 10 L5', 'L10 10', 'M10 10 LNaN 4']) assert.throws(() => hand.path({ d: bad, stroke: 'red' }), /path/, `"${bad}" is refused with a reason`); checks++;
const moved = drawn('M110 180 C110 110 190 110 190 180 L170 180 Q150 140 130 180 Z')[0];
check(numbers(drawn(cup)[0]).every((v, i) => Math.abs(numbers(moved)[i] - 100 - v) < .11), 'An outline does not tremble while the thing moves');
const wave = f => Array.from({ length: 81 }, (_, i) => ({ x: i * 5, y: 50 + 30 * Math.sin(i / 6 + f) })), line = drawn(wave(0))[0], ys = numbers(line).filter((_, i) => i % 2);
check(ys.slice(1).every((y, i) => Math.abs(y - ys[i]) < 8), 'A curve given as points stays smooth');
check(hand.path({ d: cup, stroke: 'red', p: 0 }).includes('<path') === false && paths(hand.path({ d: cup, stroke: 'red', p: .3 })).join() === drawn(cup).join(), 'An outline keeps its shape while it is drawn');
const hatched = hand.path({ d: cup, stroke: 'red', shade: 1 }), clip = hatched.match(/<clipPath id="([^"]+)"/)?.[1];
check(clip && hatched.includes(`url(#${clip})`) && !clean.path({ d: cup, stroke: 'red', shade: 1 }).includes('clipPath'), 'Hatching stays inside the outline');
const both = hand.diagram(hatched, { narrow: { body: hatched, w: 100, h: 100 } }), ids = [...both.matchAll(/<clipPath id="([^"]+)"/g)].map(m => m[1]);
check(ids.length === 2 && ids[0] !== ids[1] && ids.every(id => both.includes(`url(#${id})`)), 'The phone drawing does not depend on the hidden desktop one');
const piston = o => hand.part({ d: 'M0 0 H80 V40 H0 Z', qa: 'piston', ...o });
check(!piston({}).includes('--accent') && piston({ glow: 1 }).includes('--accent') && piston({}).includes('var(--surface)') && piston({ fill: 'var(--line)' }).includes('fill="var(--line)"'), 'A part is in pencil until it acts');
check(paths(piston({ glow: 1 })).at(-1) === paths(piston({})).at(-1), 'A part keeps its outline when it lights up');
check(/data-qa-text="valve"/.test(hand.label({ x: 0, y: 0, text: 'valve', qa: 'valve' })) && !hand.label({ x: 0, y: 0, text: 'v' }).includes('<path'), 'A label is text the checker can see, with a line only when it points');
check(hand.label({ x: 0, y: 0, text: 'a<b' }).includes('a&lt;b'), 'A label is text, not markup');
// A box from edge to edge of the drawing: every side is inside the picture, half the line and the wobble included.
const edge = hand.diagram(hand.node({ x: 0, y: 0, w: 200, h: 100, glow: 1 }), { w: 200, h: 100, narrow: { body: '', w: 50, h: 60 } }), [left, , wide] = edge.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
const across = paths(edge).flatMap(d => [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m => +m[1]));
check(Math.min(...across) - 2 > left && Math.max(...across) + 2 < left + wide && edge.includes('viewBox="-6 -6 62 72"') && hand.diagram('', { view: '3 4 5 6' }).includes('viewBox="3 4 5 6"'), 'A line on the edge of a drawing is not cut, and a camera keeps its own frame');
console.log(JSON.stringify({ ok: true, checks, scope: 'both pens of the drawing kit' }));
