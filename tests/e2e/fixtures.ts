import { test as base, expect, type Page } from '@playwright/test';

/**
 * Drawing the 3D world without a graphics card takes most of a second a frame.
 * Shaders still compile and the game runs as usual; only the drawing is left out.
 */
export function skipDrawing(): void {
  const gl = WebGL2RenderingContext.prototype as unknown as Record<string, () => void>;
  for (const call of ['clear', 'drawArrays', 'drawElements', 'blitFramebuffer', 'generateMipmap']) {
    gl[call] = () => undefined;
  }
}

/** A game with repeatable traffic and a clock that only moves when told to. */
export const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route(
      (url) => url.hostname !== 'localhost',
      (route) => route.abort(),
    );
    await page.addInitScript(skipDrawing);
    await page.addInitScript(() => {
      let seed = 1;
      Math.random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    });
    await page.clock.install({ time: 0 });
    await page.goto('/');
    await page.locator('#loading').waitFor({ state: 'detached' });
    await page.clock.pauseAt(100_000);
    await use(page);
    expect(errors).toEqual([]);
  },
});

/**
 * From the next page load on: a road without bends, for tests in which nobody steers. `lane` from
 * 0 to 1 is where all coins and traffic are.
 */
export async function straightRoad(page: Page, lane: number) {
  await page.addInitScript((value) => {
    Math.random = () => value;
    const { sin } = Math;
    Math.sin = () => 0;
    addEventListener('load', () => {
      Math.sin = sin;
    });
  }, lane);
}

/** Opens the page again, on a clock that stands still, up to the garage. */
export async function reload(page: Page) {
  await page.reload();
  await page.locator('.car-dots i').first().waitFor({ state: 'attached' });
  await page.clock.runFor(1000);
}

/** Runs the game forward until the locator is visible. */
export async function runUntilVisible(page: Page, selector: string, seconds = 420) {
  for (let i = 0; i < seconds && !(await page.locator(selector).isVisible()); i++) {
    await page.clock.runFor(1000);
  }
  await expect(page.locator(selector)).toBeVisible();
}

export { expect };
