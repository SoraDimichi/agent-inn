import { expect, test } from '@playwright/test';

// A colour that is missing in style.css makes a whole drawing disappear.
test('all drawings and fonts are there', async ({ page }) => {
  await page.goto('inside.html');
  const readMissing = () => page.evaluate(() => {
    const isDrawn = (selector: string, part?: string) => {
      const elements = [...document.querySelectorAll(selector)];
      return elements.length > 0 && elements.every(element => getComputedStyle(element, part).backgroundImage !== 'none');
    };
    const names = [...document.querySelectorAll('x-art, .window')].map(element => `.${[...element.classList].join('.')}`);
    const after = ['.bot', '.biscuit', '.keeper', '.window', '.table', '.entrance'];
    const before = ['.keeper', '.human', '.table', '.band', 'header', 'main'];
    return [
      ...names.filter(name => !isDrawn(name)),
      ...after.filter(selector => !isDrawn(selector, '::after')).map(selector => `${selector}::after`),
      ...before.filter(selector => !isDrawn(selector, '::before')).map(selector => `${selector}::before`),
      ...[...document.fonts].filter(font => font.status !== 'loaded').map(font => `${font.family} ${font.weight}`),
    ];
  });
  await expect.poll(readMissing).toEqual([]);
});

test('nothing floats, the flowers move with the page, and nothing scrolls sideways', async ({ page }) => {
  await page.goto('inside.html');
  await expect(page.locator('.door')).toBeHidden();
  expect(await page.evaluate(() => {
    const inside = [...document.querySelectorAll(':is(header, main, footer), :is(header, main, footer) *')];
    return {
      floating: inside.filter(element => ['fixed', 'sticky'].includes(getComputedStyle(element).position)).length,
      flowers: [...document.querySelectorAll('header, main')].map(element => getComputedStyle(element, '::before').position),
      sideways: document.documentElement.scrollWidth - document.body.clientWidth,
    };
  })).toEqual({ floating: 0, flowers: ['absolute', 'absolute'], sideways: 0 });
});

test('the button of the fire is in view at the end of the page', async ({ page }) => {
  await page.goto('inside.html');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator('footer audio')).toBeInViewport();
});

// Many guests read the page as plain text.
test('the source has no scripts, and its words do not stick together', { tag: '@once' }, async ({ page }) => {
  const response = await page.goto('./');
  const html = await response?.text() ?? '';
  expect(html).toContain('</html>');
  expect(html).not.toMatch(/<script|javascript:/i);
  expect(html.match(/\w<\/(?:b|span|strong|h3|q)><\w[^>]*>\w+/g) ?? []).toEqual([]);
});
