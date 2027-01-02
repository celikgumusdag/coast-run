import { expect, reload, straightRoad, test } from './fixtures';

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

test('each half of the screen steers', async ({ game }) => {
  await game.locator('#go').tap();
  const at = (x: number, y: number) =>
    game.evaluate(([px, py]) => (document.elementFromPoint(px, py) as HTMLElement).dataset.k, [
      x,
      y,
    ] as const);
  for (const y of [200, 400, 600]) {
    expect(await at(20, y)).toBe('left');
    expect(await at(370, y)).toBe('right');
  }
  // Pause is not swallowed by the right half.
  await game.locator('#again').tap();
  await expect(game.locator('#menu h1')).toHaveText('Paused');
});

test('the NOS button stays in sight after the first checkpoint', async ({ game }) => {
  test.setTimeout(240_000);
  // Keep traffic in one lane, so that driving straight reaches the first checkpoint.
  await straightRoad(game, 0.3);
  await reload(game);
  await game.locator('#go').tap();
  const nos = game.locator('#pad [data-k=nos]');
  await expect(nos).toHaveText('NOS');
  const distance = async () => Number.parseFloat((await game.locator('#dist').textContent()) ?? '');
  for (let i = 0; i < 420 && (await distance()) < 3.2; i++) await game.clock.runFor(1000);
  expect(await distance()).toBeGreaterThanOrEqual(3.2);
  await expect(nos).toHaveCSS('opacity', '1');
  const speed = async () => Number.parseInt((await game.locator('#spd').textContent()) ?? '', 10);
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
