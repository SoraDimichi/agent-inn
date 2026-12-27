// The sounds of the inn: rain on the window and a wood fire. Only arithmetic, no recordings.
// Writes site/rain.mp3 and site/fire.mp3. Run: node workshop/room.mjs
//
// Each sound is a loop of one minute at a steady level. Browsers leave a hole of about 10 ms when a loop starts over,
// so something louder happens exactly there: a few drops, or a log that pops.
import { execFileSync } from 'node:child_process';
import { random, SAMPLE_RATE, stereo, writeMp3, writeWav } from './audio.mjs';

const SECONDS = 60;
const LENGTH = SECONDS * SAMPLE_RATE;
const TURN = 2 * Math.PI;

const rnd = random(1804);

function between(low, high) {
  return low + (high - low) * rnd();
}

function noise() {
  return rnd() * 2 - 1;
}

/** The pause to the next event, when events come by chance, about `rate` in a second. */
function pause(rate) {
  return -Math.log(1 - rnd()) / rate;
}

/** Moments from `start` to `end`. After each one `step` chooses the time to the next. */
function* moments(start, end, step) {
  for (let t = start; t < end; t += step(t)) yield t;
}

function lowPass(frequency) {
  const speed = 1 - Math.exp(-TURN * frequency / SAMPLE_RATE);
  let y = 0;
  return x => y += speed * (x - y);
}

function highPass(frequency) {
  const low = lowPass(frequency);
  return x => x - low(x);
}

function chain(...filters) {
  return x => filters.reduce((value, filter) => filter(value), x);
}

/** A slow random movement around 1. Each wave fits into the loop a whole number of times, so the end meets the start. */
function swell(depth, turnsInLoop) {
  const waves = turnsInLoop.map(turns => ({ turns, phase: rnd() * TURN, level: between(.5, 1) }));
  const sum = waves.reduce((total, { level }) => total + level, 0);
  return t => 1 + depth * waves.reduce((total, { turns, phase, level }) => total + level * Math.sin(TURN * turns * t / SECONDS + phase), 0) / sum;
}

function silence() {
  return [new Float32Array(LENGTH), new Float32Array(LENGTH)];
}

/** Adds one short sound. What rings over the end goes back to the start. */
function add(channels, start, place, seconds, sound) {
  const first = Math.round(start * SAMPLE_RATE);
  const length = Math.round(seconds * SAMPLE_RATE);
  const [left, right] = stereo(place);
  for (let n = 0; n < length; n++) {
    const value = sound(n / SAMPLE_RATE);
    const at = (first + n) % LENGTH;
    channels[0][at] += value * left;
    channels[1][at] += value * right;
  }
}

/** Adds a bed of filtered noise. It is one second too long, and that second fades into the first one, so the loop has no seam. */
function addBed(channels, makeFilter, level) {
  for (const channel of channels) {
    const filter = makeFilter();
    for (let n = 0; n < SAMPLE_RATE; n++) filter(noise()); // the filter settles
    const bed = new Float32Array(LENGTH + SAMPLE_RATE).map(() => filter(noise()));
    for (let n = 0; n < LENGTH; n++) {
      const angle = n / SAMPLE_RATE * Math.PI / 2;
      const value = n < SAMPLE_RATE ? bed[n] * Math.sin(angle) + bed[LENGTH + n] * Math.cos(angle) : bed[n];
      channel[n] += value * level(n / SAMPLE_RATE);
    }
  }
}

function rain() {
  const channels = silence();
  const gust = swell(.08, [1, 2, 3, 5, 8]);
  addBed(channels, () => chain(highPass(320), lowPass(1700), lowPass(3800)), t => .34 * gust(t)); // the shower, heard through glass
  addBed(channels, () => chain(highPass(90), lowPass(380), lowPass(650)), t => .52 * gust(t)); // the roof, far and low

  const smallDrop = start => {
    const pitch = 1500 * 2 ** between(0, 2);
    const fade = between(.0015, .005);
    const level = .22 * rnd() ** 4;
    add(channels, start, between(-1, 1), fade * 7, t => level * Math.sin(TURN * pitch * t * (1 + 9 * t)) * Math.exp(-t / fade));
  };
  const tapOnGlass = (start, level) => {
    const pitch = between(850, 1700);
    const fade = between(.008, .022);
    const click = highPass(1500);
    add(channels, start, between(-.7, .7), fade * 7, t => {
      const tone = (Math.sin(TURN * pitch * t) + .5 * Math.sin(TURN * pitch * 2.31 * t) * Math.exp(-t / fade)) * Math.exp(-t / fade);
      return level * (tone + .5 * click(noise()) * Math.exp(-t / .0008));
    });
  };
  const dripOnSill = start => {
    const pitch = between(620, 820);
    const level = between(.05, .1);
    add(channels, start, -.45, .25, t => level * Math.sin(TURN * pitch * (t + 3.2 * t * t)) * Math.exp(-t / .032) * Math.min(1, t / .002));
  };

  for (const t of moments(pause(150), SECONDS, () => pause(150))) smallDrop(t);
  for (const t of moments(pause(7), SECONDS, () => pause(7))) tapOnGlass(t, .16 * rnd() ** 1.6);
  for (const t of moments(1.2, SECONDS - .5, () => between(1.7, 3.1))) dripOnSill(t);
  for (const t of [0, .004, .011, .02, .034]) tapOnGlass(t, .15); // over the hole of the loop
  return channels;
}

function fire() {
  const channels = silence();
  const draught = swell(.1, [1, 2, 5, 7]);
  const flutter = swell(.35, [61, 97, 131, 173, 211]);
  addBed(channels, () => chain(highPass(45), lowPass(150), lowPass(230)), t => .55 * draught(t) * flutter(t)); // the low breath
  addBed(channels, () => chain(highPass(1800), lowPass(6000)), t => .012 * draught(t) * flutter(t)); // a little hiss

  const spark = (start, level, place) => {
    const pitch = 1400 * 2 ** between(0, 2);
    const fade = between(.0006, .003);
    const click = highPass(900);
    add(channels, start % SECONDS, place, fade * 8, t => level * (.7 * click(noise()) + .5 * Math.sin(TURN * pitch * t)) * Math.exp(-t / fade));
  };
  const pop = start => {
    const place = between(-.4, .4);
    const level = between(.14, .3);
    const pitch = between(130, 210);
    add(channels, start, place, .16, t => level * .8 * Math.sin(TURN * pitch * t * (1 - 1.5 * t)) * Math.exp(-t / .024));
    spark(start, level, place);
    const sparks = between(3, 8);
    for (let i = 0; i < sparks; i++) spark(start + between(.01, .35), level * .5 * rnd() ** 1.5, place + between(-.2, .2));
  };

  const mood = swell(.4, [3, 4, 7, 11]);
  for (const t of moments(pause(9), SECONDS, now => pause(9 * Math.max(.15, mood(now))))) spark(t, .6 * rnd() ** 2.6, between(-.5, .5));
  for (const t of moments(0, SECONDS - 1, () => between(2.4, 6))) pop(t); // the first pop lies over the hole of the loop
  return channels;
}

/** Leaves quiet samples alone and presses loud ones together, so nothing goes over `limit`. */
function soften(sample, limit) {
  const size = Math.abs(sample);
  const knee = .7 * limit;
  if (size < knee) return sample;

  return Math.sign(sample) * (knee + .3 * limit * Math.tanh((size - knee) / (.3 * limit)));
}

/** Loudness (LUFS) of a sound file, measured by ffmpeg. */
function loudness(path) {
  const report = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostats -i "$0" -af ebur128 -f null - 2>&1 | tail -14', path], { encoding: 'utf8' });
  return Number(/I:\s+(-?[\d.]+) LUFS/.exec(report)[1]);
}

/** Writes the sound at the wanted loudness. Five milliseconds of fade on both ends keep the hole of the loop from clicking. */
function save(name, channels, wanted) {
  const fade = .005 * SAMPLE_RATE;
  const write = gain => writeWav(name, LENGTH, (channel, n) => {
    const edge = Math.min(1, (Math.min(n, LENGTH - 1 - n) + 1) / fade);
    return Math.round(soften(channels[channel][n] * gain, .35) * edge * 32767);
  });
  const firstGain = .2;
  const measured = loudness(write(firstGain));
  const mp3 = writeMp3(name, write(firstGain * 10 ** ((wanted - measured) / 20)), 7);
  console.log(`${name}: ${loudness(mp3)} LUFS`);
}

save('rain', rain(), -24);
save('fire', fire(), -27);
