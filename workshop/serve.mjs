// Serves the folder site, for a look before the push and for the tests: node workshop/serve.mjs [port]
// A player asks for parts of a sound file when it jumps, so this server can send parts.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { makeInside } from './inside.mjs';

const SITE = join(import.meta.dirname, '../site');
const PORT = Number(process.argv[2] ?? 8765);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

/** "bytes=100-199" gives [100, 199]. Without a range it is the whole file. */
function readRange(header, size) {
  const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(header ?? '') ?? [];
  return [Number(from ?? 0), to ? Math.min(Number(to), size - 1) : size - 1];
}

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/inside.html') return response.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }).end(makeInside());

  // normalize() removes "..", so nobody leaves the folder
  const path = join(SITE, normalize(decodeURIComponent(pathname)).replace(/\/$/, '/index.html'));
  const file = statSync(path, { throwIfNoEntry: false });
  if (!file?.isFile()) return response.writeHead(404).end('not here');

  const [first, last] = readRange(request.headers.range, file.size);
  response.writeHead(request.headers.range ? 206 : 200, {
    'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
    'content-length': last - first + 1,
    'content-range': `bytes ${first}-${last}/${file.size}`,
    'accept-ranges': 'bytes',
    'cache-control': 'no-store',
  });
  createReadStream(path, { start: first, end: last }).pipe(response);
}).listen(PORT, 'localhost', () => console.log(`http://localhost:${PORT}/`));
