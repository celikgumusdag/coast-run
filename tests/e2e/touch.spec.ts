import { expect, runUntilVisible, test } from './fixtures';

test.use({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true });

test('pause panel offers Resume, Restart and Main Menu', async ({ game }) => {
  await game.locator('#go').tap();
  await expect(game.locator('#pad')).toBeVisible();
  await game.locator('#again').tap();
  await expect(game.locator('#menu h1')).toHaveText('Paused');
  await expect(game.locator('#resume')).toBeVisible();
  await expect(game.locator('#go')).toHaveText('Restart');
  await game.locator('#toMenu').tap();
  await expect(game.locator('#go')).toHaveText('Start Race');
});

test('Toddler Mode starts by itself and can be finished', async ({ game }) => {
  test.setTimeout(240_000);
  await game.locator('#go').tap();
  await runUntilVisible(game, '#toddler');
  await game.clock.runFor(5500);
  await expect(game.locator('#time')).toHaveText('∞');
  await expect(game.locator('#pad')).toHaveClass('toddler');
  await runUntilVisible(game, '#menu', 900);
  await expect(game.locator('#menu h1')).toHaveText('You win!');
  await expect(game.locator('#msg')).toHaveText('You drove all 10 km in Toddler Mode!');
  await expect(game.locator('[data-fastest=easy]')).toBeHidden();
});
