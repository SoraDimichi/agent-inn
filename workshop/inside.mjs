// The page behind the door. It is index.html once more, but here the fire burns by itself and things move.
// The local server makes it for each visit. The deploy writes it: node workshop/inside.mjs > site/inside.html
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CHANGES = [
  ['<body>', '<body class="inside">'],
  ['preload="none" src="fire.mp3"', 'autoplay src="fire.mp3"'],
];

export function makeInside() {
  const page = readFileSync(join(import.meta.dirname, '../site/index.html'), 'utf8');
  return CHANGES.reduce((html, [from, to]) => {
    if (html.split(from).length !== 2) throw new Error(`index.html must contain this exactly once: ${from}`);

    return html.replace(from, to);
  }, page);
}

if (process.argv[1] === import.meta.filename) process.stdout.write(makeInside());
