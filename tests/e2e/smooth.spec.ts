import { expect, test } from '@playwright/test';
import { skipDrawing } from './fixtures';

/** Counts the shader programs the game has built, and makes every picture take too long. */
function slowDevice() {
  const counter = window as unknown as { programs: number };
  counter.programs = 0;
  const { linkProgram } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.linkProgram = function (program) {
    counter.programs++;
    linkProgram.call(this, program);
  };
  const next = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (step) =>
    next((time) => {
      const end = performance.now() + 30;
      while (performance.now() < end);
      step(time);
    });
}

test('a slow phone gets a simpler picture without building every shader again', async ({
  page,
}) => {
  await page.addInitScript(skipDrawing);
  await page.addInitScript(slowDevice);
  await page.goto('/');
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 });
  const pixels = () =>
    page
      .locator('#c')
      .evaluate((c) => (c as HTMLCanvasElement).width * (c as HTMLCanvasElement).height);
  const programs = () => page.evaluate(() => (window as unknown as { programs: number }).programs);

  await page.waitForTimeout(1000); // the menu readies the race
  const before = await programs();
  await page.keyboard.press('Space');
  await page.keyboard.down('w');
  await page.keyboard.down('s');
  await expect.poll(pixels, { timeout: 30_000 }).toBeLessThan(0.61e6);
  await page.waitForTimeout(1500);
  const built = (await programs()) - before;
  expect(built).toBe(0);
});
