import { expect, test } from '@playwright/test';
import { comeIn, comeInQuietly, countMoving, expectQuiet, expectSounds, readTextBox, Sound } from './inn';

test('the door is shut and silent, and all of its text is in view', async ({ page }) => {
  await page.goto('./');
  const door = page.locator('.door');
  await expect(door).toBeVisible();
  await expect(page.locator('.door p')).toBeInViewport({ ratio: .99 });
  expect(await door.evaluate(element => element.scrollHeight - element.clientHeight), 'nothing to scroll').toBe(0);
  await expectSounds(page, []);
});

test('"Come in" opens the door, the title stays in place, the fire crackles and things move', async ({ page }) => {
  await page.goto('./');
  const title = await readTextBox(page.locator('.door b'));
  await comeIn(page);
  expect(await readTextBox(page.locator('h1'))).toEqual(title);
  await expectSounds(page, [Sound.Fire]);
  expect(await countMoving(page)).toBeGreaterThan(15);
});

// The door says that things move, so a click on it is a yes.
test('things also move for a guest whose system asks for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await comeIn(page);
  expect(await countMoving(page)).toBeGreaterThan(15);
});

test('the quiet way has no sound and no motion', async ({ page }) => {
  await page.goto('./');
  await comeInQuietly(page);
  await expectQuiet(page);
});

test('"Make it quiet" ends sound and motion', async ({ page }) => {
  await page.goto('inside.html');
  await page.getByRole('link', { name: 'Make it quiet' }).click();
  await expect(page).toHaveURL(/\/#quiet$/);
  await expectQuiet(page);
});

test('the Back button shuts the door and ends the sound', { tag: '@once' }, async ({ page }) => {
  await page.goto('./');
  await comeIn(page);
  await expectSounds(page, [Sound.Fire]);
  await page.goBack({ waitUntil: 'commit' });
  await expect(page.locator('.door')).toBeVisible();
  await expectSounds(page, []);
});

// This is the window of a guest with a zoom of 400 percent.
test('a door that is too low for its text scrolls', { tag: '@once' }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto('./');
  await page.locator('.door b').hover();
  await page.mouse.wheel(0, 500);
  await expect(page.locator('.door p')).toBeInViewport({ ratio: .99 });
});
