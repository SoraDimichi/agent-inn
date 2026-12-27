import { expect, test } from '@playwright/test';

test('one guest talks at a time', async ({ page }) => {
  await page.goto('#quiet');
  for (const guest of ['Cron', 'Nit', 'Webster', 'Babel', 'Maestro', 'Dolores']) {
    await page.locator('.table summary', { hasText: guest }).click();
    await expect(page.locator('.table p:visible')).toHaveText(new RegExp(`^${guest}, the `));
  }
});

test('the free seat gives a guest a place and a drink', async ({ page }) => {
  await page.goto('#quiet');
  await expect(page.locator('.you')).toHaveText(/Free/);
  await page.locator('.you').click();
  await expect(page.getByRole('radio', { name: 'Warm Cache' })).toBeChecked();
  await expect(page.locator('.you .after')).toBeVisible();
});

test('each drink can be chosen', async ({ page }) => {
  await page.goto('#quiet');
  for (const drink of ['Dark Mode', 'Garbage Collector', 'Temperature Zero', 'Temperature Two', 'Warm Cache']) {
    await page.getByText(drink, { exact: true }).click();
    await expect(page.getByRole('radio', { name: drink })).toBeChecked();
  }
});
