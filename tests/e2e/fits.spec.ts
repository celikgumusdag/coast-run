import type { Page } from '@playwright/test';
import { expect, reload, runUntilVisible, test } from './fixtures';

const SCREENS = [
  ['a small phone', 320, 568, true],
  ['a phone', 375, 667, true],
  ['a tall phone', 412, 915, true],
  ['a small phone sideways', 667, 375, true],
  ['a phone sideways', 740, 360, true],
  ['a tall phone sideways', 915, 412, true],
  ['a tablet', 820, 1180, true],
  ['a tablet sideways', 1180, 820, true],
  ['a small tablet sideways', 1024, 768, true],
  ['a game portal', 800, 450, false],
  ['a laptop', 1366, 768, false],
  ['a large screen', 1920, 1080, false],
] as const;

/** Buttons that can be seen but lie partly outside the window, and any scrolling. */
const misfits = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const menu = document.querySelector('#menu');
    if (menu && menu.scrollHeight > menu.clientHeight) {
      found.push(`menu scrolls ${menu.scrollHeight} > ${menu.clientHeight}`);
    }
    for (const el of document.querySelectorAll(
      'button, .hud-box, h1, #earned, #daily, #hint, #extras, .car-stats, .car-name, .car-lock, .stats-strip span',
    )) {
      const box = el.getBoundingClientRect();
      if (box.width === 0) continue;
      if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) {
        found.push(`${el.id || el.className || el.tagName} is cut off`);
      }
    }
    return found;
  });

for (const [name, width, height, touch] of SCREENS) {
  test.describe(`on ${name} (${width} x ${height})`, () => {
    test.use({ viewport: { width, height }, isMobile: touch, hasTouch: touch });

    test('every screen fits', async ({ game }) => {
      // The fullest menu: a car for sale, money and a record on every level.
      await game.evaluate(() => {
        localStorage.setItem('coast-money', '6990');
        for (const level of ['easy', 'medium', 'hard']) {
          localStorage.setItem(`coast-time-15km-${level}`, '101.5');
        }
      });
      await reload(game);
      await game.getByRole('button', { name: 'Previous car' }).click();
      await expect(game.locator('.car-lock')).toBeVisible();
      expect(await misfits(game), 'garage').toEqual([]);

      await game.locator('#go').click();
      await game.clock.runFor(1000);
      await expect(game.locator('#hint')).toBeVisible();
      expect(await misfits(game), 'race').toEqual([]);
      if (touch) {
        await game.locator('#again').click();
        expect(await misfits(game), 'paused').toEqual([]);
        await game.locator('#resume').click();
      }
      await runUntilVisible(game, '#menu');
      await expect(game.locator('#earned')).toBeVisible();
      expect(await misfits(game), 'time is up').toEqual([]);
    });
  });
}
