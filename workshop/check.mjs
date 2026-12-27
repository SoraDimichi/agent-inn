// Walks through the inn like a guest, with JavaScript off and in six window sizes. Needs Playwright and its Chromium.
//
//   node workshop/check.mjs                          the files in the folder site, no server needed
//   node workshop/check.mjs <url>                    a page on the web
//   node workshop/check.mjs <url> <chrome> <chrome>  in two open Chromes, for example http://127.0.0.1:9333 http://127.0.0.1:9334.
//                                                    Start both with --mute-audio, and the second one also with
//                                                    --autoplay-policy=no-user-gesture-required.
//
// PLAYWRIGHT=<path to playwright/index.mjs> says where Playwright is, if it is not installed here.
// Pictures for your own eyes are in the folder agent-inn of the temporary folder. The exit code is 1 if a check fails.
import { existsSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');

const LOCAL = 'http://agent-inn.test/'; // no real address: openPage answers from the folder
const SITE = join(import.meta.dirname, '../site');
const [, , url = LOCAL, chrome, chromeWithSound] = process.argv;
const PICTURES = join(tmpdir(), 'agent-inn');
const SIZES = {
  desktop: [1440, 900],
  laptop: [1366, 650],
  tablet: [768, 1024],
  sideways: [844, 390],
  phone: [390, 844],
  small: [320, 640],
};
const GUESTS = ['cron', 'nit', 'webster', 'babel', 'maestro', 'dolores'];
const DRINKS = ['dark', 'garbage', 'zero', 'two', 'cache'];

const results = [];

function check(where, what, passed, found) {
  results.push(Boolean(passed));
  if (!passed) console.log(`FAIL  ${where}: ${what}`, JSON.stringify(found) ?? '');
}

/** Waits until something is true, up to 15 seconds. A fixed pause would be too short on a busy computer. */
async function becomes(condition) {
  const end = Date.now() + 15_000;
  while (Date.now() < end) {
    if (await condition()) return true;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  return false;
}

/** What a guest sees and hears now. After "Come in" the player of the fire is inside the object, on every other way it is a plain one. */
function look(page) {
  return page.evaluate(() => {
    const own = document.querySelector('.sound object').contentDocument?.querySelector('audio');
    const players = [...document.querySelectorAll('audio'), ...(own ? [own] : [])];
    return {
      shut: getComputedStyle(document.querySelector('.door')).visibility === 'visible',
      sounds: players.filter(player => !player.paused && player.currentTime > 0).map(player => player.getAttribute('src')),
      moving: document.getAnimations().filter(animation => animation.playState === 'running').length,
    };
  });
}

function opens(page) {
  return becomes(async () => !(await look(page)).shut);
}

/** True as soon as exactly these sounds play. */
function hears(page, ...names) {
  const wanted = names.map(name => `${name}.mp3`).toSorted().join();
  return becomes(async () => (await look(page)).sounds.toSorted().join() === wanted);
}

/** Inside, but without sound and without motion, also a second later. */
async function isQuiet(page) {
  await opens(page);
  await page.waitForTimeout(1000);
  const { shut, sounds, moving } = await look(page);
  return !shut && !sounds.length && !moving;
}

async function pressPlay(page, name) {
  // A click on a player that still loads starts the sound, but the player loses the focus.
  await becomes(() => page.evaluate(name => {
    const player = document.querySelector(`audio[src="${name}.mp3"]`);
    return player.preload === 'none' || player.readyState > 0;
  }, name));
  const [x, y] = await page.evaluate(name => {
    const object = document.querySelector('.sound object');
    const player = name === 'fire' && object.contentDocument ? object : document.querySelector(`audio[src="${name}.mp3"]`);
    player.scrollIntoView({ block: 'center' });
    const box = player.getBoundingClientRect();
    return [box.left + 26, box.top + box.height / 2];
  }, name);
  await page.waitForTimeout(150); // the browser draws the new place first
  await page.mouse.click(x, y);
}

function score(page) {
  return page.evaluate(() => {
    const band = document.querySelector('.band');
    return { place: getComputedStyle(band, '::before').translate, line: getComputedStyle(band, '::after').content !== 'none' };
  });
}

function spotOf(page, selector) {
  return page.evaluate(selector => {
    const text = document.createRange();
    text.selectNodeContents(document.querySelector(selector));
    const { left, top, width, height } = text.getBoundingClientRect();
    return [left, top, width, height];
  }, selector);
}

/** Drawings and fonts that did not arrive. A colour that is missing in style.css also makes a drawing disappear. */
function missingArt(page) {
  return page.evaluate(() => {
    const isDrawn = (element, part) => element && getComputedStyle(element, part).backgroundImage !== 'none';
    const after = ['.bot', '.biscuit', '.keeper', '.window', '.table', '.entrance'];
    const before = ['.keeper', '.human', '.table', '.band', 'header', 'main'];
    return [
      ...[...document.querySelectorAll('x-art, .window')].filter(element => !isDrawn(element)).map(element => element.className),
      ...after.filter(selector => !isDrawn(document.querySelector(selector), '::after')).map(selector => `${selector}::after`),
      ...before.filter(selector => !isDrawn(document.querySelector(selector), '::before')).map(selector => `${selector}::before`),
      ...[...document.fonts].filter(font => font.status !== 'loaded').map(font => `font ${font.family} ${font.weight}`),
    ];
  });
}

/** The door opens, the title stays, only the fire crackles, and each sound has a button. */
async function comeIn({ where, openPage, picture }) {
  const page = await openPage();
  const door = await look(page);
  check(where, 'the door is shut and silent', door.shut && !door.sounds.length, door);
  check(where, 'the whole text of the door is in view, without scrolling', await page.evaluate(() => {
    const door = document.querySelector('.door');
    return door.scrollHeight === door.clientHeight && document.querySelector('.door p').getBoundingClientRect().bottom <= innerHeight + 1;
  }));
  await picture(page, 'door');

  const before = await spotOf(page, '.door b');
  await page.click('.door a');
  check(where, '"Come in" opens the door', await opens(page));
  const after = await spotOf(page, 'h1');
  check(where, 'the title stays in place', after.every((value, i) => Math.abs(value - before[i]) < 1), [before, after]);
  check(where, 'only the fire starts by itself', await hears(page, 'fire'), await look(page));
  check(where, 'things move', (await look(page)).moving > 15, await look(page));
  const missing = await missingArt(page);
  check(where, 'all drawings and fonts are there', !missing.length, missing);
  await picture(page, 'inside');

  const layout = await page.evaluate(() => {
    const all = [...document.querySelectorAll('header, header *, main, main *, footer, footer *')];
    return {
      floating: all.filter(element => ['fixed', 'sticky'].includes(getComputedStyle(element).position)).length,
      meadow: ['header', 'main'].map(selector => getComputedStyle(document.querySelector(selector), '::before').position),
      sideways: document.documentElement.scrollWidth - document.body.clientWidth,
    };
  });
  check(where, 'nothing floats over the page', layout.floating === 0, layout);
  check(where, 'the flowers move with the page', layout.meadow.every(position => position === 'absolute'), layout);
  check(where, 'nothing scrolls sideways', layout.sideways === 0, layout);

  await pressPlay(page, 'fire');
  check(where, 'the button by the hearth stops the fire', await hears(page), await look(page));
  check(where, 'a click leaves the button small', await page.evaluate(() => {
    const player = document.querySelector('.sound object').contentDocument.querySelector('audio');
    return getComputedStyle(player).clipPath.startsWith('circle(18px');
  }));
  await pressPlay(page, 'fire');
  check(where, 'and lights it again', await hears(page, 'fire'), await look(page));
  for (const name of ['four-bars-late', 'rain']) {
    await pressPlay(page, name);
    check(where, `${name} plays together with the fire`, await hears(page, 'fire', name), await look(page));
    if (name === 'four-bars-late') {
      const { place } = await score(page);
      check(where, 'the notes slide', await becomes(async () => (await score(page)).place !== place), place);
      check(where, 'under the line', (await score(page)).line);
    }
    await pressPlay(page, name);
    check(where, `${name} stops alone`, await hears(page, 'fire'), await look(page));
  }

  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);
  await picture(page, 'end');
  const button = await page.evaluate(() => {
    const { top, bottom } = document.querySelector('footer object').getBoundingClientRect();
    return { top, bottom, height: innerHeight };
  });
  check(where, 'the button of the fire is in view at the end of the page', button.top >= 0 && button.bottom <= button.height, button);

  await page.click('.hush a');
  check(where, '"Make it quiet" gives silence', await isQuiet(page), await look(page));
}

/** No sound, nothing moves, and everything else works. */
async function comeInQuietly({ where, openPage }) {
  const page = await openPage();
  await page.click('.door p a');
  check(where, 'the quiet way is quiet', await isQuiet(page), await look(page));

  for (const guest of GUESTS) {
    await page.click(`.${guest} summary`);
    const talking = await page.evaluate(() => [...document.querySelectorAll('.table [open]')].map(element => element.className));
    check(where, `${guest} talks alone`, talking.join() === guest, talking);
  }
  await page.click('.you');
  check(where, 'the free seat gets a guest and a drink', await page.evaluate(() => {
    return document.querySelector('#cache').checked && getComputedStyle(document.querySelector('.after')).display !== 'none';
  }));
  for (const drink of DRINKS) {
    await page.click(`.${drink}`);
    check(where, `${drink} is poured`, await page.isChecked(`.${drink} input`));
  }

  await pressPlay(page, 'four-bars-late');
  check(where, 'the song plays on the quiet way too', await hears(page, 'four-bars-late'), await look(page));
  const { place } = await score(page);
  await page.waitForTimeout(1000);
  const later = await score(page);
  check(where, 'and its notes stand still', later.place === place && !later.line, later);
}

/** A guest without a mouse: Tab leads through the whole inn, the door stays open, and each player shows itself. */
async function walkWithTab({ where, openPage, picture }, start = '') {
  const page = await openPage();
  if (start) {
    await page.goto(url + start);
    await opens(page);
  }
  const stops = [];
  do {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => {
      const box = document.activeElement;
      const element = box.contentDocument?.activeElement ?? box;
      const { left, right } = box.getBoundingClientRect();
      return {
        name: element.getAttribute('src') ?? element.textContent.trim().slice(0, 20),
        inside: Boolean(box.closest('header, main, footer')),
        shut: getComputedStyle(document.querySelector('.door')).visibility === 'visible',
        whole: !getComputedStyle(element).clipPath.startsWith('circle(18px') && left >= 0 && right <= document.body.clientWidth,
      };
    }));
    if (stops.at(-1).name === 'fire.mp3' && stops.at(-2).name !== 'fire.mp3') await picture(page, 'keyboard');
  } while (stops.at(-1).inside || stops.length <= 2);

  const inside = stops.filter(stop => stop.inside);
  check(where, 'Tab leads to all players', ['four-bars-late', 'rain', 'fire'].every(name => inside.some(stop => stop.name === `${name}.mp3`)), stops);
  check(where, 'the door stays open behind the guest', inside.every(stop => !stop.shut), inside.filter(stop => stop.shut));
  const cut = inside.filter(stop => stop.name.endsWith('.mp3') && !stop.whole);
  check(where, 'a player is whole as long as one of its buttons has the focus', !cut.length, cut);

  await page.focus('.cron summary');
  await page.mouse.click(4, 300);
  check(where, 'a click beside the text does not shut the door', !(await look(page)).shut);
}

/** The same walk after "Come in", because there the fire has another player. */
function walkWithTabAfterComeIn(guest) {
  return walkWithTab({ ...guest, where: `${guest.where}, after "Come in"` }, '?in#inn');
}

/** Some systems ask pages for less motion. The door says that things move, so "Come in" is a yes. */
async function askForLessMotion({ where, openPage }) {
  const page = await openPage({ reducedMotion: 'reduce' });
  await page.click('.door a');
  await opens(page);
  check(where, 'less motion: things move after "Come in"', (await look(page)).moving > 15, await look(page));
}

/** Some browsers allow sound without a click. There too only "Come in" lights the fire. */
async function soundAllowed({ where, openPage }) {
  const page = await openPage();
  const loaded = [];
  page.on('request', request => loaded.push(request.url()));
  const fireIsOut = async () => {
    await page.waitForTimeout(1000);
    return !(await look(page)).sounds.length && !loaded.some(address => address.includes('/fire.'));
  };

  await page.goto(url);
  check(where, 'the door is silent, and the fire is not even loaded', await fireIsOut(), loaded);
  await page.click('.door p a');
  check(where, 'the quiet way too', await isQuiet(page) && await fireIsOut(), loaded);
  await page.goto(url);
  await page.click('.door a');
  check(where, '"Come in" lights the fire', await hears(page, 'fire'), await look(page));

  loaded.length = 0;
  await page.goBack({ waitUntil: 'commit' }); // Chrome may take the page from its memory, and then nothing loads
  check(where, 'the door is silent again after Back', await fireIsOut() && (await look(page)).shut, loaded);
}

/** A door that is too low for its text scrolls. This is the window at a zoom of 400 percent. */
async function zoomIn({ where, openPage }) {
  const page = await openPage();
  const [scrolls, readable] = await page.evaluate(() => {
    const door = document.querySelector('.door');
    door.scrollTo(0, door.scrollHeight);
    return [door.scrollTop > 0, document.querySelector('.door p').getBoundingClientRect().bottom <= innerHeight + 1];
  });
  check(where, 'the door scrolls to the end of its text', scrolls && readable, [scrolls, readable]);
}

/** Many guests read the page as plain text. */
async function readAsText({ where, openPage }) {
  const page = await openPage();
  const html = await (await page.goto(url)).text();
  const glued = html.match(/\w<\/(?:b|span|strong|h3|q)><\w[^>]*>\w+/g) ?? [];
  check(where, 'no words stick together', !glued.length, glued);
  check(where, 'the page has no scripts', !/<script|javascript:/i.test(html));
}

function guest(browser, where, [width, height]) {
  return {
    where,
    // Each page gets its own profile: pages of one profile share six connections, and waiting sounds hold them.
    openPage: async (options = {}) => {
      const context = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: false, ...options });
      await context.route(`${LOCAL}**`, route => {
        const { pathname } = new URL(route.request().url());
        const path = join(SITE, pathname === '/' ? 'index.html' : pathname);
        return route.fulfill(existsSync(path) ? { path } : { status: 404 });
      });
      const page = await context.newPage();
      page.setDefaultTimeout(15_000);
      await page.goto(url);
      return page;
    },
    picture: async (page, name) => {
      if (chrome) return; // too slow with many pages in a real Chrome
      await page.screenshot({ path: join(PICTURES, `${where}-${name}.jpg`), type: 'jpeg', quality: 88 });
    },
  };
}

function open(address, autoplayPolicy) {
  if (address) return chromium.connectOverCDP(address);

  // Playwright hides the scrollbar. Guests have one, and it takes room.
  return chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'], args: [`--autoplay-policy=${autoplayPolicy}`] });
}

async function close(browser) {
  if (!chrome) return browser.close();

  const session = await browser.newBrowserCDPSession();
  return session.send('Browser.close');
}

async function walk(way, guest) {
  try {
    await way(guest);
  } catch (error) {
    check(guest.where, `${way.name} came to its end`, false, String(error).slice(0, 300));
  }
}

/** Side by side, but not more walks at a time than the computer can handle. */
async function walkAll(walks) {
  const waiting = [...walks];
  const lane = async () => {
    while (waiting.length) await waiting.shift()();
  };
  await Promise.all(Array.from({ length: Math.ceil(availableParallelism() / 2) }, lane));
}

const [browser, browserWithSound] = await Promise.all([
  open(chrome, 'document-user-activation-required'),
  open(chromeWithSound, 'no-user-gesture-required'),
]);
const guests = Object.entries(SIZES).map(([where, size]) => guest(browser, where, size));
const ways = [comeIn, comeInQuietly, walkWithTab, walkWithTabAfterComeIn, askForLessMotion];
await walkAll([
  ...guests.flatMap(guest => ways.map(way => () => walk(way, guest))),
  () => walk(soundAllowed, guest(browserWithSound, 'sound allowed', SIZES.desktop)),
  () => walk(zoomIn, guest(browser, 'zoom 400 %', [320, 256])),
  () => walk(readAsText, guest(browser, 'plain text', SIZES.desktop)),
]);
await Promise.all([browser, browserWithSound].map(close));

const failed = results.filter(passed => !passed).length;
console.log(failed ? `${failed} of ${results.length} checks failed` : `All ${results.length} checks passed`);
process.exitCode = failed ? 1 : 0;
