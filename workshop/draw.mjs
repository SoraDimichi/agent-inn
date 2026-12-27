// Draws the figures as CSS backgrounds. Writes site/art.css. Run: node workshop/draw.mjs
// A figure becomes a stack of flat rectangles, one em is one stitch.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { COLOURS, COUNTRY, EYELIDS, FIGURES, MUG_COLOURS, WINDOW_FRAME, WINDOW_SILL } from './figures.mjs';

const GUESTS = ['cron', 'nit', 'webster', 'you', 'dolores', 'babel', 'maestro'];
const THINGS = [
  'mug', 'side', 'hearth', 'fire', 'biscuit', 'zzz', 'quill', 'lute', 'book', 'entrance', 'lantern', 'sign',
  'keeper', 'needle', 'tail', 'human', 'wave',
];
// Most figures have a class with their name. These do not.
const SELECTORS = {
  ...Object.fromEntries(GUESTS.map(guest => [guest, `.${guest} .bot`])),
  mug: '.mug, .bot::after',
  side: '.table::before, .table::after',
  zzz: '.biscuit::after',
  needle: '.keeper::before',
  tail: '.keeper::after',
  wave: '.human::before',
};
// Each flower has a tile of its own size, so the meadow does not repeat in view.
const FLOWERS = {
  daisy: { width: 23, height: 19, x: 3, y: 2 },
  rosebud: { width: 29, height: 17, x: 14, y: 9 },
  bell: { width: 31, height: 23, x: 8, y: 14 },
  poppy: { width: 27, height: 13, x: 21, y: 5 },
};

/** A stitch as one number, for sets. */
function stitch(x, y) {
  return y * 1000 + x;
}

function stitchesOf({ x, y, width, height }) {
  return Array.from({ length: width * height }, (_, i) => stitch(x + i % width, y + Math.floor(i / width)));
}

/** The rectangle inside `allowed` that covers the most missing stitches. Of two equal ones the smaller wins. */
function findBest(missing, allowed) {
  let best = { gain: 0, size: 0 };
  for (const start of allowed) {
    const x = start % 1000;
    const y = Math.floor(start / 1000);
    let width = Infinity;
    for (let height = 1; allowed.has(stitch(x, y + height - 1)); height++) {
      let run = 0;
      while (run < width && allowed.has(stitch(x + run, y + height - 1))) run++;
      width = run;
      const rectangle = { x, y, width, height };
      const gain = stitchesOf(rectangle).filter(each => missing.has(each)).length;
      const size = width * height;
      if (gain > best.gain || (gain === best.gain && size < best.size)) best = { gain, size, rectangle };
    }
  }
  return best.rectangle;
}

/** Covers the wanted stitches with few rectangles. They may also lie on other allowed stitches: there a higher colour hides them. */
function cover(wanted, allowed) {
  const rectangles = [];
  let missing = wanted;
  while (missing.size) {
    const best = findBest(missing, allowed);
    rectangles.push(best);
    missing = missing.difference(new Set(stitchesOf(best)));
  }
  return rectangles;
}

/** The stitches of each colour in a figure. */
function readParts(name) {
  const rows = FIGURES[name];
  if (new Set(rows.map(row => row.length)).size !== 1) throw new Error(`${name}: the rows are not equally long`);

  const stitches = rows.flatMap((row, y) => [...row].map((colour, x) => ({ colour, at: stitch(x, y) }))).filter(({ colour }) => colour !== '.');
  const parts = Map.groupBy(stitches, ({ colour }) => colour);
  const unknown = [...parts.keys()].filter(colour => !(colour in COLOURS) && !(colour in MUG_COLOURS));
  if (unknown.length) throw new Error(`${name}: no colour for ${unknown}`);

  return new Map([...parts].map(([colour, members]) => [colour, new Set(members.map(({ at }) => at))]));
}

function assertSamePicture(name, stack, parts) {
  const painted = new Map(stack.flatMap(({ colour, ...rectangle }) => stitchesOf(rectangle).map(at => [at, colour])));
  const wanted = [...parts].flatMap(([colour, stitches]) => [...stitches].map(at => [at, colour]));
  if (painted.size === wanted.length && wanted.every(([at, colour]) => painted.get(at) === colour)) return;

  throw new Error(`${name}: the rectangles do not give the figure`);
}

/** The rectangles of a figure, the top one first. The largest colour lies at the bottom, and the smaller ones hide parts of it. */
function plan(name) {
  const parts = readParts(name);
  const order = [...parts.keys()].toSorted((a, b) => parts.get(b).size - parts.get(a).size);
  const stack = order.flatMap((colour, i) => {
    const allowed = new Set(order.slice(i).flatMap(later => [...parts.get(later)]));
    return cover(parts.get(colour), allowed).map(rectangle => ({ colour, ...rectangle }));
  });
  assertSamePicture(name, stack, parts);
  return stack.toReversed();
}

function em(number) {
  return number ? `${number}em` : '0';
}

/** A CSS value with one background layer after the other, in lines of 150 characters at most. */
function wrap(layers) {
  return layers.reduce((lines, layer, i) => {
    const part = layer + (i < layers.length - 1 ? ',' : ';');
    const line = lines.at(-1);
    return line.length + part.length > 150 ? [...lines, part] : [...lines.slice(0, -1), `${line} ${part}`.trimStart()];
  }, ['']).join('\n    ');
}

function layersOf(stack) {
  const names = { ...COLOURS, ...MUG_COLOURS };
  return wrap(stack.map(({ colour, x, y, width, height }) => `var(--t-${names[colour]}) ${em(x)} ${em(y)}/${em(width)} ${em(height)}`));
}

function guestRule(name) {
  // A guest needs more room than the figure: the mug stands beside it. style.css gives that size.
  const lids = name in EYELIDS ? `  --lids: ${layersOf(EYELIDS[name])}\n` : '';
  return `${SELECTORS[name]} {\n${lids}  --art: ${layersOf(plan(name))}\n}`;
}

function thingRule(name) {
  const rows = FIGURES[name];
  const size = `width: ${em(rows[0].length)}; height: ${em(rows.length)};`;
  return `${SELECTORS[name] ?? `.${name}`} {\n  ${size}\n  --art: ${layersOf(plan(name))}\n}`;
}

function windowRules() {
  const sill = Object.entries(WINDOW_SILL).flatMap(([name, [dx, dy]]) => plan(name).map(({ x, y, ...rest }) => ({ ...rest, x: x + dx, y: y + dy })));
  return [
    `.window {\n  --art: ${layersOf(COUNTRY)}\n}`,
    `.window::after {\n  --art: ${layersOf([...sill, ...WINDOW_FRAME])}\n}`,
  ];
}

function meadowRule() {
  const layers = Object.entries(FLOWERS).flatMap(([name, tile]) => plan(name).map(({ colour, x, y, width, height }) => {
    const petal = `conic-gradient(from 270deg at ${em(width)} ${em(height)}, var(--${COLOURS[colour]}) 90deg, #0000 0)`;
    return `${petal} ${em(tile.x + x)} ${em(tile.y + y)}/${em(tile.width)} ${em(tile.height)}`;
  }));
  return `header::before, main::before, .entrance::after {\n  --art: ${layers.join(',\n    ')};\n}`;
}

const css = `/* Generated by workshop/draw.mjs from workshop/figures.mjs. Do not edit.
   Each layer is a flat rectangle: colour x y/width height. The first one is on top, one em is one stitch.
   --t-<colour> is a tile of that colour. */
:root {
${Object.values(COLOURS).map(name => `  --t-${name}: linear-gradient(var(--${name}) 0 0);`).join('\n')}
}
.bot, .mug { --t-drink: linear-gradient(var(--drink) 0 0); --t-top: linear-gradient(var(--top) 0 0); }

${[...GUESTS.map(guestRule), ...THINGS.map(thingRule), ...windowRules(), meadowRule()].join('\n')}
`;
writeFileSync(join(import.meta.dirname, '../site/art.css'), css);
console.log(`${Object.keys(FIGURES).length} figures, ${css.length} bytes in art.css`);
