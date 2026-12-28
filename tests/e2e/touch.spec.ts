import { expect, reload, runUntilVisible, test } from './fixtures';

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

test('buttons fade after the first checkpoint but still work', async ({ game }) => {
  test.setTimeout(240_000);
  // Keep traffic in one lane, so that driving straight reaches the first checkpoint.
  await game.addInitScript(() => {
    Math.random = () => 0.3;
    // Nobody steers in this test, so the road is built without bends.
    const { sin } = Math;
    Math.sin = () => 0;
    addEventListener('load', () => {
      Math.sin = sin;
    });
  });
  await reload(game);
  await game.locator('#go').tap();
  const nos = game.locator('#pad [data-k=nos]');
  await expect(nos).toHaveText('NOS');
  await expect(nos).toHaveCSS('opacity', '1');

  await game.clock.runFor(6000);
  await expect(nos).toHaveCSS('opacity', '1');
  await runUntilVisible(game, '#pad.invisible');
  await expect(nos).toHaveCSS('opacity', '0');
  expect(
    Number.parseFloat((await game.locator('#dist').textContent()) ?? ''),
  ).toBeGreaterThanOrEqual(3);
  const speed = async () => Number.parseInt((await game.locator('#spd').textContent()) ?? '', 10);
  // It cannot be seen any more, but it still burns.
  await game.clock.runFor(16_000);
  await nos.dispatchEvent('pointerdown');
  await game.clock.runFor(600);
  await expect(game.locator('#nos')).toHaveClass(/burning/);
  expect(await speed()).toBeGreaterThan(250);
  await nos.dispatchEvent('pointerup');
});

test('tapping an arrow quickly changes the car every time, without zooming', async ({ game }) => {
  await game.evaluate(() => {
    const seen: boolean[] = [];
    Object.assign(window, { seen });
    window.addEventListener('touchend', (event) => seen.push(event.defaultPrevented));
  });
  const current = () =>
    game
      .locator('.car-dots i')
      .evaluateAll((dots) => dots.findIndex((dot) => dot.classList.contains('on')));
  expect(await current()).toBe(0);
  const next = game.locator('.car-arrow[data-step="1"]');
  for (let i = 0; i < 3; i++) await next.tap();
  expect(await current()).toBe(3);
  // The first tap is an ordinary one; the browser never sees a double tap after it.
  const seen = await game.evaluate(() => (window as unknown as { seen: boolean[] }).seen);
  expect(seen).toEqual([false, true, true]);
  await game.locator('label', { hasText: 'Hard' }).tap();
  await expect(game.locator('input[value=hard]')).toBeChecked();
});
