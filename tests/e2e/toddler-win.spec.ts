import { expect, runUntilVisible, test } from './fixtures';

for (const [name, viewport] of [
  ['a phone held upright', { width: 375, height: 667 }],
  ['a phone held sideways', { width: 740, height: 360 }],
  ['a tablet held upright', { width: 820, height: 1180 }],
  ['a tablet held sideways', { width: 1180, height: 820 }],
] as const) {
  test.describe(`at the end of a Toddler Mode race on ${name}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true });

    test('another car can be picked before driving again', async ({ game }) => {
      test.setTimeout(240_000);
      await game.locator('#toddler').tap();
      await runUntilVisible(game, '#menu.toddler-win', 900);
      const menu = game.locator('#menu');
      expect(await menu.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);

      const car = game.locator('.car-name');
      const first = await car.textContent();
      await game.getByRole('button', { name: 'Next car' }).tap();
      await expect(car).not.toHaveText(first ?? '');
      const picked = await car.textContent();

      await game.waitForTimeout(400); // the new car slides in on real time
      await game.screenshot({ path: `test-results/toddler-win-${viewport.width}.png` });
      await game.locator('#toddler').tap();
      await game.clock.runFor(100);
      await expect(menu).toBeHidden();
      await expect(car).toHaveText(picked ?? '');
    });
  });
}
