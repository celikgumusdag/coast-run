import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { skipDrawing } from './fixtures';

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
  await page.addInitScript(skipDrawing);
  await page.route('**/*.css', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('/');
  await expect.poll(() => isSharp(page)).toBe(true);
});

test('follows the canvas when it changes size without a window resize', async ({ page }) => {
  await page.addInitScript(skipDrawing);
  await page.goto('/');
  await page.locator('#game').evaluate((game) => {
    game.style.height = '400px';
  });
  await expect.poll(() => isSharp(page)).toBe(true);
});

test('draws the coast in 3D', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /shader|WebGL/i.test(message.text())) {
      problems.push(message.text());
    }
  });
  await page.setViewportSize({ width: 300, height: 500 });
  await page.goto('/');
  await page.locator('#go').tap();
  // An empty canvas is a few hundred bytes; a sunset is not.
  await expect
    .poll(async () => (await page.locator('#c').screenshot({ type: 'png' })).length, {
      timeout: 60_000,
    })
    .toBeGreaterThan(60_000);
  expect(problems).toEqual([]);
});

test('says so when the browser cannot draw in 3D', async ({ page }) => {
  await page.addInitScript(() => {
    const canvas = HTMLCanvasElement.prototype as unknown as {
      getContext: (type: string) => unknown;
    };
    const original = canvas.getContext;
    canvas.getContext = function (type) {
      return type.startsWith('webgl') ? null : original.call(this, type);
    };
  });
  await page.goto('/');
  await expect(page.locator('#msg')).toContainText('needs WebGL 2');
  await expect(page.locator('#go')).toBeHidden();
});
