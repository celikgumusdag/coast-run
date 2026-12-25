import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true });

/** True once the drawing buffer matches the size the canvas has on screen. */
const isSharp = (page: Page) =>
  page.locator('#c').evaluate((canvas: HTMLCanvasElement) => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    return (
      canvas.width === Math.floor(canvas.clientWidth * dpr) &&
      canvas.height === Math.floor(canvas.clientHeight * dpr)
    );
  });

test('draws at full size when the stylesheet arrives late', async ({ page }) => {
  await page.route('**/*.css', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('/');
  await expect.poll(() => isSharp(page)).toBe(true);
});

test('follows the canvas when it changes size without a window resize', async ({ page }) => {
  await page.goto('/');
  await page.locator('#game').evaluate((game) => {
    game.style.height = '400px';
  });
  await expect.poll(() => isSharp(page)).toBe(true);
});
