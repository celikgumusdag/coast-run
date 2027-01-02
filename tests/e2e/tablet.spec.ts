import { expect, runUntilVisible, test } from './fixtures';

for (const [name, viewport] of [
  ['upright', { width: 820, height: 1180 }],
  ['sideways', { width: 1180, height: 820 }],
  ['sideways with browser bars', { width: 1024, height: 660 }],
] as const) {
  test.describe(`on a tablet held ${name}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true });

    test('every screen fits and has large buttons', async ({ game }) => {
      const menu = game.locator('#menu');
      const fits = () => menu.evaluate((el) => el.scrollHeight <= el.clientHeight);
      const height = async (selector: string) =>
        (await game.locator(selector).boundingBox())?.height ?? 0;
      expect(await fits()).toBe(true);
      expect(await height('#go')).toBeGreaterThan(80);

      await game.locator('#go').tap();
      await game.clock.runFor(100);
      expect(await height('#pad [data-k=nos]')).toBeGreaterThanOrEqual(100);
      const left = await game.locator('#pad [data-k=left]').boundingBox();
      expect(left?.width).toBe(viewport.width / 2);
      expect(left?.height).toBe(viewport.height);
      const boxes = await game
        .locator('.hud-box')
        .evaluateAll((all) => all.map((box) => `${box.clientWidth} x ${box.clientHeight}`));
      expect(new Set(boxes).size).toBe(1);
      await runUntilVisible(game, '#menu');
      expect(await fits()).toBe(true);
    });
  });
}
