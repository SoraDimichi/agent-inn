// "Four Bars Late": one tune for four lutes, each one four bars behind the one before.
// Writes site/four-bars-late.mp3 and the score in site/band.css. Run: node workshop/tune.mjs
// The same notes stand on the page (index.html), and the score moves at this tempo (.band in style.css).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { random, SAMPLE_RATE, SITE, stereo, writeMp3, writeWav } from './audio.mjs';

// ABC notation: one line is one phrase of four bars, six eighths in a bar.
const TUNE = `
A2d f2e | e2d c3 | A2c f2e | d3 B3
f3 a3 | g2f e3 | f2g a3 | g2f d3
A,DF DFD | G,CE CEC | A,CF CFC | B,DG DGD
D,3 A,3 | C,3 G,3 | F,3 C3 | G,3 G,2E,`;
const PHRASES = TUNE.trim().split('\n').map(phrase => phrase.split('|').map(readBar));

const EIGHTH = 60 / 66 / 3; // seconds, at 66 beats a minute
const EIGHTHS_IN_BAR = 6;
const EIGHTHS_IN_PHRASE = 4 * EIGHTHS_IN_BAR;
const ROUNDS = 2;
const LENGTH = Math.round(44 * EIGHTHS_IN_BAR * EIGHTH * SAMPLE_RATE); // 44 bars: two rounds, and the last lute finishes

const LUTES = [
  { place: -.55, pluckedAt: .13, detune: 2.1 },
  { place: .5, pluckedAt: .17, detune: 2.6 },
  { place: -.2, pluckedAt: .21, detune: 1.8 },
  { place: .22, pluckedAt: .11, detune: 2.9 },
];
const PHRASE_LEVEL = [1, .78, .6, 1.05];
const PHRASE_RING = [.06, .06, .34, .12]; // seconds that a string sounds after its note
const PHRASE_COLOUR = ['weld', 'rose', 'woad', 'leaf'];

const rnd = random(1804);
const plucked = new Map();

function readBar(bar) {
  return [...bar.matchAll(/([A-Ga-g])(,*)(\d*)/g)].map(([, letter, commas, eighths]) => {
    const octave = (letter === letter.toLowerCase() ? 5 : 4) - commas.length;
    const step = 'CDEFGAB'.indexOf(letter.toUpperCase());
    return {
      name: letter.toUpperCase() + octave,
      step: octave * 7 + step,
      midi: 12 * (octave + 1) + [0, 2, 4, 5, 7, 9, 11][step],
      eighths: Number(eighths || 1),
    };
  });
}

function frequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** All notes of a phrase, each with the eighth on which it starts. */
function notesOf(phrase) {
  let start = 0;
  return phrase.flat().map(note => {
    const timed = { ...note, start };
    start += note.eighths;
    return timed;
  });
}

function assertBarsAddUp() {
  const isFull = bar => bar.reduce((sum, note) => sum + note.eighths, 0) === EIGHTHS_IN_BAR;
  if (PHRASES.length === 4 && PHRASES.every(phrase => phrase.length === 4 && phrase.every(isFull))) return;

  throw new Error('The bars do not add up.');
}

/** All four phrases sound at the same time, so on each main beat all pairs must agree. */
function assertHarmony() {
  const harsh = new Set([1, 2, 6, 10, 11]); // semitones
  const beats = PHRASES.map(phrase => notesOf(phrase).flatMap(note => Array(note.eighths).fill(note)));
  const clashes = [0, 3, 6, 9, 12, 15, 18, 21].flatMap(eighth => {
    const chord = beats.map(phrase => phrase[eighth]);
    return chord.flatMap((low, i) => chord.slice(i + 1)
      .filter(high => harsh.has(Math.abs(low.midi - high.midi) % 12))
      .map(high => `eighth ${eighth}: ${low.name} and ${high.name}`));
  });
  if (clashes.length) throw new Error(`The phrases clash. ${clashes.join(', ')}`);
}

/** How strongly the wooden body answers to a frequency: three soft peaks, and less of the highs. */
function body(f) {
  const peak = (centre, width) => Math.exp(-(((f - centre) / width) ** 2));
  return (.5 + .8 * peak(120, 45) + .7 * peak(235, 75) + .5 * peak(480, 170)) / (1 + (f / 2400) ** 2);
}

/** One note of a lute: a pair of strings, a little out of tune with each other, and the noise of the finger. */
function pluck(midi, seconds, lute) {
  const key = [midi, seconds, lute.place].join();
  if (plucked.has(key)) return plucked.get(key);

  const length = Math.round((seconds + .6) * SAMPLE_RATE);
  const sound = new Float32Array(length);
  const pitch = frequency(midi);
  const ring = Math.min(3, Math.max(.7, 2.3 * (196 / pitch) ** .6));
  for (const side of [-1, 1]) {
    const string = pitch * 2 ** (side * lute.detune / 1200);
    for (let k = 1; k * string < 7500; k++) {
      // One overtone: a sine that fades, computed from its last two values.
      const w = 2 * Math.PI * k * string / SAMPLE_RATE;
      const fade = Math.exp(-(1 + .33 * (k - 1)) / (ring * SAMPLE_RATE));
      const level = Math.abs(Math.sin(Math.PI * k * lute.pluckedAt)) / k ** 1.1 * body(k * string);
      const next = 2 * fade * Math.cos(w);
      const back = fade * fade;
      let before = 0;
      let now = level * fade * Math.sin(w);
      for (let n = 1; n < length; n++) {
        sound[n] += now;
        const after = next * now - back * before;
        before = now;
        now = after;
      }
    }
  }
  let finger = 0;
  for (let n = 0; n < 700; n++) {
    finger += .25 * ((rnd() * 2 - 1) - finger);
    sound[n] += finger * .5 * Math.exp(-n / 130);
  }
  const damped = seconds * SAMPLE_RATE;
  for (let n = 0; n < length; n++) {
    const attack = Math.min(1, n / 60);
    const damping = n > damped ? Math.exp(-(n - damped) / (.085 * SAMPLE_RATE)) : 1;
    sound[n] *= attack * damping * Math.min(1, (length - n) / 400);
  }

  plucked.set(key, sound);
  return sound;
}

/** Plays the given lutes into one loop. What rings over the end goes back to the start. */
function play(lutes, rounds) {
  const channels = [new Float32Array(LENGTH), new Float32Array(LENGTH)];
  const add = (sound, first, level, [left, right]) => {
    for (let n = 0; n < sound.length; n++) {
      const at = (first + n) % LENGTH;
      channels[0][at] += sound[n] * level * left;
      channels[1][at] += sound[n] * level * right;
    }
  };
  const phrases = lutes.flatMap(number => Array.from({ length: rounds * PHRASES.length }, (_, i) => ({
    lute: LUTES[number], phrase: i % PHRASES.length, start: (number + i) * EIGHTHS_IN_PHRASE,
  })));
  for (const { lute, phrase, start } of phrases) {
    for (const note of notesOf(PHRASES[phrase])) {
      const eighth = start + note.start;
      const accent = { 0: 1, 3: .88 }[eighth % EIGHTHS_IN_BAR] ?? .72;
      const level = PHRASE_LEVEL[phrase] * accent * (.95 + .1 * rnd());
      const sound = pluck(note.midi, note.eighths * EIGHTH + PHRASE_RING[phrase], lute);
      const first = Math.round((eighth * EIGHTH + (rnd() - .5) * .01) * SAMPLE_RATE) + LENGTH;
      add(sound, first, level, stereo(lute.place));
    }
  }
  return channels;
}

/** A small stone room: eight echoes that feed each other. The second pass starts with the tail of the first, so the loop has no seam. */
function echo([left, right]) {
  const delays = [1327, 1559, 1801, 2053, 2281, 2543, 2857, 3109];
  const lines = delays.map(delay => new Float32Array(delay));
  const fades = delays.map(delay => 10 ** (-3 * delay / (1.25 * SAMPLE_RATE)));
  const soft = delays.map(() => 0);
  const heard = new Float32Array(delays.length);
  const echoes = [new Float32Array(LENGTH), new Float32Array(LENGTH)];
  const position = delays.map(() => 0);
  for (let pass = 0; pass < 2; pass++) {
    for (let n = 0; n < LENGTH; n++) {
      const from = (n - 700 + LENGTH) % LENGTH;
      const input = (left[from] + right[from]) * .35;
      let sum = 0;
      for (let i = 0; i < delays.length; i++) {
        soft[i] += .42 * (lines[i][position[i]] - soft[i]);
        heard[i] = soft[i] * fades[i];
        sum += heard[i];
      }
      let a = 0;
      let b = 0;
      for (let i = 0; i < delays.length; i++) {
        lines[i][position[i]] = input + heard[i] - sum / 4;
        position[i] = (position[i] + 1) % delays[i];
        const signed = heard[i] * (i & 2 ? -1 : 1);
        if (i & 1) a += signed;
        else b += signed;
      }
      if (pass === 0) continue;

      echoes[0][n] = a;
      echoes[1][n] = b;
    }
  }
  return echoes;
}

/** Listens to one lute alone: at each note the written pitch must be louder than its neighbours. */
function assertPitch() {
  const [left, right] = play([0], 1);
  const power = (first, length, f) => {
    let re = 0;
    let im = 0;
    for (let n = 0; n < length; n++) {
      const x = (left[first + n] + right[first + n]) * (1 - Math.cos(2 * Math.PI * n / length));
      const angle = 2 * Math.PI * f * n / SAMPLE_RATE;
      re += x * Math.cos(angle);
      im += x * Math.sin(angle);
    }
    return re * re + im * im;
  };
  const notes = PHRASES.flatMap((phrase, i) => notesOf(phrase).map(note => ({ ...note, start: note.start + i * EIGHTHS_IN_PHRASE })));
  const wrong = notes.filter((note, i) => {
    const first = Math.round((note.start * EIGHTH + .01) * SAMPLE_RATE);
    const length = Math.round(Math.max(.29, note.eighths * EIGHTH * .9) * SAMPLE_RATE);
    const stillRinging = notes.slice(Math.max(0, i - 2), i).map(({ midi }) => midi);
    const written = power(first, length, frequency(note.midi));
    return [-3, -2, -1, 1, 2, 3]
      .filter(semitones => !stillRinging.includes(note.midi + semitones))
      .some(semitones => power(first, length, frequency(note.midi) * 2 ** (semitones / 12)) >= written);
  });
  if (wrong.length) throw new Error(`Wrong pitch: ${wrong.map(({ name, start }) => `${name} at eighth ${start}`).join(', ')}`);
}

/** Mixes the echo in and brings the loudest sample to -1.5 dB. */
function mix(dry, wet) {
  let peak = 0;
  for (let n = 0; n < LENGTH; n++) {
    dry[0][n] += .3 * wet[0][n];
    dry[1][n] += .3 * wet[1][n];
    peak = Math.max(peak, Math.abs(dry[0][n]), Math.abs(dry[1][n]));
  }
  const gain = 10 ** (-1.5 / 20) / peak;
  return dry.map(channel => channel.map(sample => sample * gain));
}

/** The score as cloth: all four phrases at once, 24 eighths across, one row for each note of the scale. */
function scoreLayers() {
  const topRow = 41; // the step of the highest note that fits
  return PHRASES.flatMap((phrase, i) => {
    const colour = `var(--${PHRASE_COLOUR[i]})`;
    return [...Map.groupBy(notesOf(phrase), note => note.step)].map(([step, notes]) => {
      let end = 0;
      const stops = notes.flatMap(note => {
        const gap = note.start === end ? [] : [`#0000 0 ${note.start}em`];
        end = note.start + note.eighths - .25;
        return [...gap, `${colour} 0 ${end}em`];
      });
      return `linear-gradient(90deg, ${stops.join(', ')}, #0000 0) 0 ${topRow - step}em/${EIGHTHS_IN_PHRASE}em 1em`;
    });
  });
}

assertBarsAddUp();
assertHarmony();
assertPitch();

const dry = play([0, 1, 2, 3], ROUNDS);
const channels = mix(dry, echo(dry));
// Two random numbers hide the steps of the 16 bit samples.
const wav = writeWav('four-bars-late', LENGTH, (channel, n) => Math.round(channels[channel][n] * 32767 + rnd() - rnd()));
writeMp3('four-bars-late', wav, 6, { title: 'Four Bars Late', artist: 'Claude' });

const layers = scoreLayers();
writeFileSync(join(SITE, 'band.css'), `/* Generated by workshop/tune.mjs. Do not edit.
   The score of "Four Bars Late": all four lutes at once, 24 eighths across, one row for each note of the scale. */
.band::before {
  --art: ${layers.join(',\n    ')};
}
`);
console.log(`${LENGTH / SAMPLE_RATE} seconds of music, ${layers.length} layers in the score`);
