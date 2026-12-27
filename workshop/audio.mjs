// What tune.mjs and room.mjs share: repeatable random numbers, stereo places, WAV and MP3 files.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const SITE = join(import.meta.dirname, '../site');
export const SAMPLE_RATE = 44100;

/** Mulberry32. The same seed always gives the same numbers, so each run writes the same file. */
export function random(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** The loudness of a sound in the left and in the right ear. Its place goes from -1 (left) to 1 (right). */
export function stereo(place) {
  const angle = (place + 1) * Math.PI / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

/** Writes 16 bit stereo into the temporary folder. `sample(channel, n)` gives a whole number from -32767 to 32767. */
export function writeWav(name, length, sample) {
  const file = Buffer.alloc(44 + length * 4);
  file.write('RIFF', 0);
  file.writeUInt32LE(36 + length * 4, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16); // size of the format block
  file.writeUInt16LE(1, 20); // plain samples
  file.writeUInt16LE(2, 22); // channels
  file.writeUInt32LE(SAMPLE_RATE, 24);
  file.writeUInt32LE(SAMPLE_RATE * 4, 28); // bytes for each second
  file.writeUInt16LE(4, 32); // bytes for each pair of samples
  file.writeUInt16LE(16, 34); // bits for each sample
  file.write('data', 36);
  file.writeUInt32LE(length * 4, 40);
  for (let n = 0; n < length; n++) {
    file.writeInt16LE(sample(0, n), 44 + n * 4);
    file.writeInt16LE(sample(1, n), 46 + n * 4);
  }

  const path = join(tmpdir(), `${name}.wav`);
  writeFileSync(path, file);
  return path;
}

/** Quality goes from 0 (best) to 9 (smallest). */
export function writeMp3(name, wav, quality, tags = {}) {
  const path = join(SITE, `${name}.mp3`);
  const metadata = Object.entries(tags).flatMap(([key, value]) => ['-metadata', `${key}=${value}`]);
  const encoder = ['-c:a', 'libmp3lame', '-q:a', String(quality)];
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, ...encoder, ...metadata, path]);
  return path;
}
