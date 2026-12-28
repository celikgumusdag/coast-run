import { expect, reload, runUntilVisible, straightRoad, test } from './fixtures';

test('a car for sale can be looked at but not driven', async ({ game }) => {
  const next = game.getByRole('button', { name: 'Next car' });
  const lock = game.locator('.car-lock');
  await expect(lock).toBeHidden();
  await next.click();
  await expect(game.locator('.car-buy')).toBeDisabled();
  await expect(lock).toContainText('$250 to go');
  await expect(game.locator('.car-stats')).toContainText('Top speed 250 km/h');
  await expect(game.locator('.car-dots i.locked')).toHaveCount(9);

  // What you would buy is in plain view: nothing lies over the car.
  await expect(game.locator('.car-name')).toHaveText('Formula');
  await expect(game.locator('.car-name')).toBeVisible();
  const [stage, price] = await Promise.all(
    ['.car-stage', '.car-lock'].map((part) => game.locator(part).boundingBox()),
  );
  expect(price?.y).toBeGreaterThanOrEqual((stage?.y ?? 0) + (stage?.height ?? 0));

  // The race starts in your own car, and the menu says so afterwards.
  await game.locator('#go').click();
  await expect(game.locator('#menu')).toBeHidden();
  await game.keyboard.press('r');
  await expect(game.locator('.car-name')).toHaveText('Muscle car');
  await expect(lock).toBeHidden();
});

test('collected dollars buy a car', async ({ game }) => {
  await straightRoad(game, 0.5);
  await game.evaluate(() => localStorage.setItem('coast-money', '240'));
  await reload(game);
  await expect(game.locator('#money')).toHaveText('$240');
  await game.keyboard.press('Space');
  await game.keyboard.down('w');
  await game.clock.runFor(15_000);
  await game.keyboard.up('w');
  await runUntilVisible(game, '#menu');
  await expect(game.locator('#earned strong')).toHaveText(/^\+\$\d+/);
  await expect(game.locator('#result .goal')).toContainText('Formula');
  await expect(game.locator('#result .goal')).toContainText('Ready to buy!');

  await game.locator('#toMenu').click();
  await expect(game.locator('#earned')).toBeHidden();
  await game.getByRole('button', { name: 'Next car' }).click();
  await game.locator('.car-buy').click();
  await expect(game.locator('.car-lock')).toBeHidden();
  await reload(game);
  await expect(game.locator('.car-name')).toHaveText('Formula');
  await expect(game.locator('.car-lock')).toBeHidden();
});

test('taking the first coins and starting over earns nothing', async ({ game }) => {
  await straightRoad(game, 0.5);
  await reload(game);
  await game.keyboard.press('Space');
  await game.keyboard.down('w');
  for (let i = 0; i < 30 && (await game.locator('#cash').textContent()) === '$0'; i++) {
    await game.clock.runFor(1000);
  }
  await expect(game.locator('#cash')).not.toHaveText('$0');
  await game.keyboard.press('r');
  await expect(game.locator('#money')).toHaveText('$0');
});

test('nitrous burns while its key is held', async ({ game }) => {
  await game.keyboard.press('Space');
  await game.keyboard.down('w');
  await game.clock.runFor(3000);
  await game.keyboard.down('s');
  await game.clock.runFor(300);
  await expect(game.locator('#nos')).toHaveClass(/burning/);
  await game.keyboard.up('s');
  await game.clock.runFor(100);
  await expect(game.locator('#nos')).not.toHaveClass(/burning/);
});

test('the first race teaches the keys, the next one does not', async ({ game }) => {
  const hint = game.locator('#hint');
  await expect(hint).toBeHidden();
  await game.keyboard.press('Space');
  await game.clock.runFor(500);
  await expect(hint).toHaveText('Hold W or ↑ to drive');
  await game.keyboard.down('w');
  await game.clock.runFor(5000);
  await expect(hint).toHaveText('Steer with A D or ← →');
  await game.keyboard.down('a');
  await game.clock.runFor(100);
  await game.keyboard.up('a');
  await game.clock.runFor(2000);
  await expect(hint).toHaveText('Hold S or Shift for NOS');
  await game.keyboard.down('s');
  await game.clock.runFor(2000);
  await game.keyboard.up('s');
  await expect(hint).toHaveText('Collect $ to buy faster cars');
  await game.clock.runFor(17000);
  await expect(hint).toBeHidden();

  await game.keyboard.press('r');
  await reload(game);
  await game.keyboard.press('Space');
  await game.clock.runFor(500);
  await expect(hint).toBeHidden();
});

test.describe('inside CrazyGames', () => {
  test.use({
    viewport: { width: 800, height: 450 },
    extraHTTPHeaders: { referer: 'https://www.crazygames.com/game/coast-run' },
  });

  test('there is no tiny text and no other server', async ({ game }) => {
    const small = await game.locator('body').evaluate((body) =>
      [...body.querySelectorAll('*')]
        .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
        .filter((el) => Number.parseFloat(getComputedStyle(el).fontSize) < 11)
        .map((el) => el.outerHTML),
    );
    expect(small).toEqual([]);
    const font = await game.evaluate(() => document.fonts.load("20px 'Racing Sans One'"));
    expect(font.length).toBeGreaterThan(0);
  });
});
