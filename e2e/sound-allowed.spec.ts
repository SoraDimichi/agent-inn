import { expect, test } from '@playwright/test';
import { comeIn, comeInQuietly, expectQuiet, expectSounds, Sound } from './inn';

// Some browsers allow sound without a click. There too only "Come in" lights the fire.
test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } });
test.skip(({ browserName }) => browserName !== 'chromium', 'only Chromium has this switch');

test('the fire is not even loaded before "Come in"', { tag: '@once' }, async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', request => loaded.push(new URL(request.url()).pathname));
  const fire = () => loaded.filter(path => path.includes('/fire.'));

  await page.goto('./');
  await page.waitForTimeout(1000);
  await expectSounds(page, []);
  expect(fire(), 'at the door').toEqual([]);

  await comeInQuietly(page);
  await expectQuiet(page);
  expect(fire(), 'on the quiet way').toEqual([]);

  await page.goto('./');
  await comeIn(page);
  await expectSounds(page, [Sound.Fire]);
});
