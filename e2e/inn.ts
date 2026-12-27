import { expect, type Locator, type Page } from '@playwright/test';

export enum Sound {
  Fire = 'fire.mp3',
  Song = 'four-bars-late.mp3',
  Rain = 'rain.mp3',
}

/** The sounds that a guest hears now. */
function readSounds(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll('audio')]
    .filter(player => !player.paused && player.currentTime > 0)
    .map(player => player.getAttribute('src'))
    .toSorted());
}

export function countMoving(page: Page) {
  return page.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running').length);
}

/** Exactly these sounds play, or will play in a moment. */
export async function expectSounds(page: Page, sounds: Sound[]) {
  await expect.poll(() => readSounds(page), { message: 'the sounds that play', timeout: 10_000 }).toEqual(sounds.toSorted());
}

/** Inside, but without sound and without motion, also a second later. */
export async function expectQuiet(page: Page) {
  await expect(page.locator('.door')).toBeHidden();
  await page.waitForTimeout(1000);
  expect(await readSounds(page), 'the sounds that play').toEqual([]);
  expect(await countMoving(page), 'things that move').toBe(0);
}

export async function comeIn(page: Page) {
  await page.getByText('Come in', { exact: true }).click();
  await expect(page.locator('.door')).toBeHidden();
}

export async function comeInQuietly(page: Page) {
  await page.getByRole('link', { name: 'come in quietly' }).click();
  await expect(page.locator('.door')).toBeHidden();
}

export function findPlayer(page: Page, sound: Sound) {
  return page.locator(`audio[src="${sound}"]`);
}

/** The play button is at the left end of a player. In a wide player WebKit has a button for 15 seconds back before it. */
export async function pressPlay(page: Page, sound: Sound) {
  const isWebKit = page.context().browser()?.browserType().name() === 'webkit';
  await findPlayer(page, sound).click({ position: { x: isWebKit && sound === Sound.Song ? 54 : 26, y: 15 } });
}

/** The place of a title, without the empty room around it. Before its font arrives it has another size. */
export async function readTitleBox(title: Locator) {
  await expect.poll(() => title.evaluate(() => document.fonts.check('1em Jacquard')), { message: 'the font of the title' }).toBe(true);
  return title.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
  });
}
