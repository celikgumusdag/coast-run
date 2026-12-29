import { expect, test } from '@playwright/test';
import { skipDrawing } from './fixtures';

const isScript = (url: URL) => /\.(js|ts)$/.test(url.pathname);

test('a loading screen covers the menu until the car is there', async ({ page }) => {
  await page.addInitScript(skipDrawing);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(isScript, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('#loading')).toBeVisible();
  const covered = () =>
    page.evaluate(
      () => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('#loading') != null,
    );
  expect(await covered()).toBe(true);
  await expect(page.locator('#loading small')).toHaveText(/^v\d+\.\d+\.\d+$/);
  // The bar only ever grows, and is not full before the game is there.
  const left = () =>
    page
      .locator('#loading i')
      .evaluate((bar) => new DOMMatrix(getComputedStyle(bar, '::before').transform).m41);
  const early = await left();
  await page.waitForTimeout(700);
  const later = await left();
  expect(later).toBeGreaterThan(early);
  expect(later).toBeLessThan(0);

  release();
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('.car-name')).not.toBeEmpty();
});

test('a failed download offers another try', async ({ page }) => {
  await page.route(isScript, (route) => route.abort());
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('#loading')).toContainText('could not be loaded');
  await page.unrouteAll();
  await page.addInitScript(skipDrawing);
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 });
});
