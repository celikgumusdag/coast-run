import { expect, type Page, test } from '@playwright/test';
import { skipDrawing } from './fixtures';

/** Listens in on whatever reaches the speakers. */
async function tapSpeakers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (...args: unknown[]) => AudioNode;
    let speakers: AnalyserNode | undefined;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        speakers ??= this.context.createAnalyser();
        speakers.fftSize = 16_384;
        connect.call(this, speakers);
        Object.assign(window, { speakers });
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
  });
}

const loudness = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const { speakers } = window as unknown as { speakers?: AnalyserNode };
    if (speakers?.context.state !== 'running') return 0;
    const samples = new Float32Array(speakers.fftSize);
    speakers.getFloatTimeDomainData(samples);
    return Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
  });

test('the engine runs during a race and falls silent when paused', async ({ page }) => {
  await page.addInitScript(skipDrawing);
  await tapSpeakers(page);
  await page.goto('/');
  await page.locator('.car-dots i').first().waitFor({ state: 'attached' });
  await page.keyboard.press('Space');
  await page.keyboard.down('w');
  await expect.poll(() => loudness(page), { timeout: 15_000 }).toBeGreaterThan(0.02);
  await page.keyboard.press('p');
  await expect.poll(() => loudness(page), { timeout: 5_000 }).toBeLessThan(0.0005);
});
