import { expect, test, type Page } from '@playwright/test';
import { expectSounds, findPlayer, pressPlay, Sound } from './inn';

test.skip(({ browserName }) => browserName === 'firefox', 'Firefox cannot stop a sound on a computer without a sound card');

/** The score is a band of notes that slides under a line. */
function readScore(page: Page) {
  return page.locator('.band').evaluate(band => ({
    place: getComputedStyle(band, '::before').translate,
    line: getComputedStyle(band, '::after').content !== 'none',
  }));
}

test('the button by the hearth stops the fire and lights it again', async ({ page }) => {
  await page.goto('inside.html');
  await pressPlay(page, Sound.Fire);
  await expectSounds(page, [Sound.Fire]);
  await pressPlay(page, Sound.Fire);
  await expectSounds(page, []);
  await expect(findPlayer(page, Sound.Fire), 'a click leaves the button small').toHaveCSS('clip-path', /^circle\(18px/);
});

test('the song plays, its notes slide under the line, and it stops', async ({ page }) => {
  await page.goto('inside.html');
  await pressPlay(page, Sound.Song);
  await expectSounds(page, [Sound.Song]);
  const { place } = await readScore(page);
  await expect.poll(async () => (await readScore(page)).place).not.toBe(place);
  expect((await readScore(page)).line).toBe(true);
  await pressPlay(page, Sound.Song);
  await expectSounds(page, []);
});

test('the rain plays and stops', async ({ page }) => {
  await page.goto('inside.html');
  await pressPlay(page, Sound.Rain);
  await expectSounds(page, [Sound.Rain]);
  await pressPlay(page, Sound.Rain);
  await expectSounds(page, []);
});

test('all three sounds play together', { tag: '@once' }, async ({ page }) => {
  await page.goto('inside.html');
  await pressPlay(page, Sound.Fire);
  await pressPlay(page, Sound.Song);
  await pressPlay(page, Sound.Rain);
  await expectSounds(page, [Sound.Fire, Sound.Song, Sound.Rain]);
});

test('on the quiet way the song plays, but its notes stand still', async ({ page }) => {
  await page.goto('#quiet');
  await pressPlay(page, Sound.Song);
  await expectSounds(page, [Sound.Song]);
  await page.waitForTimeout(1000);
  expect(await readScore(page)).toEqual({ place: 'none', line: false });
});

test('on the quiet way the fire has a button too', async ({ page }) => {
  await page.goto('#quiet');
  await pressPlay(page, Sound.Fire);
  await expectSounds(page, [Sound.Fire]);
});
