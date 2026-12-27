import { expect, test, type Page } from '@playwright/test';
import { Sound } from './inn';

type Stop = Awaited<ReturnType<typeof readStop>>;

/** Presses Tab until the focus leaves the page. */
async function walk(page: Page) {
  const stops: Stop[] = [];
  do {
    await page.keyboard.press('Tab');
    stops.push(await readStop(page));
  } while (stops.at(-1)?.onPage && stops.length < 60);
  return stops.filter(stop => stop.onPage);
}

function readStop(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement ?? document.body;
    const { left, right, top, bottom } = element.getBoundingClientRect();
    const door = document.querySelector('.door');
    return {
      onPage: element !== document.body,
      name: element.getAttribute('src') || element.id || element.textContent?.trim(),
      behindTheDoor: !element.closest('.door') && door !== null && getComputedStyle(door).visibility === 'visible',
      // The right end of a small player is there, but cut off.
      whole: left >= 0 && right <= document.body.clientWidth && document.elementFromPoint(right - 12, (top + bottom) / 2) === element,
    };
  });
}

// Sounds that are loaded have more buttons, so there are two walks.
for (const [way, address] of [['from the door', './'], ['after "Come in"', 'inside.html']]) {
  test(`Tab leads through the whole inn, ${way}`, async ({ page }) => {
    await page.goto(address);
    if (address !== './') await expect(page.locator('.door')).toBeHidden();
    const stops = await walk(page);
    expect(stops.map(stop => stop.name)).toEqual(expect.arrayContaining(Object.values(Sound)));
    expect(stops.filter(stop => stop.behindTheDoor), 'stops that the door covers').toEqual([]);
    expect(stops.filter(stop => stop.name?.endsWith('.mp3') && !stop.whole), 'players that hide some of their buttons').toEqual([]);
  });
}

test('a click beside the text does not shut the door again', async ({ page }) => {
  await page.goto('./');
  await page.locator('.cron summary').focus();
  await expect(page.locator('.door')).toBeHidden();
  await page.mouse.click(4, 300);
  await expect(page.locator('.door')).toBeHidden();
});
