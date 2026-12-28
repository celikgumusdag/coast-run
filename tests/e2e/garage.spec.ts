import { expect, runUntilVisible, test } from './fixtures';

test('a car for sale can be looked at but not driven', async ({ game }) => {
  const next = game.getByRole('button', { name: 'Next car' });
  const lock = game.locator('.car-lock');
  await next.click();
  await expect(lock).toBeHidden();
  await next.click();
  await next.click();
  await expect(game.locator('.car-buy')).toBeDisabled();
  await expect(lock).toContainText('$500 to go');
  await expect(game.locator('.car-stats')).toContainText('Top speed 270 km/h');
  await expect(game.locator('.car-dots i.locked')).toHaveCount(7);

  // The race starts in your own car, and the menu says so afterwards.
  await game.locator('#go').click();
  await expect(game.locator('#menu')).toBeHidden();
  await game.keyboard.press('r');
  await expect(game.locator('.car-name')).toHaveText('Sports car');
  await expect(lock).toBeHidden();
});

test('collected dollars buy a car', async ({ game }) => {
  await game.evaluate(() => localStorage.setItem('coast-money', '490'));
  await game.reload();
  await expect(game.locator('#money')).toHaveText('$490');
  await game.keyboard.press('Space');
  await game.keyboard.down('w');
  await runUntilVisible(game, '#menu');
  await expect(game.locator('#earned strong')).toHaveText(/^\+\$\d+/);
  await expect(game.locator('#earned')).toContainText('You can buy the Dune buggy!');

  await game.keyboard.up('w');
  await game.locator('#toMenu').click();
  await expect(game.locator('#earned')).toBeHidden();
  for (let i = 0; i < 3; i++) await game.getByRole('button', { name: 'Next car' }).click();
  await game.locator('.car-buy').click();
  await expect(game.locator('.car-lock')).toBeHidden();
  await game.reload();
  await expect(game.locator('.car-name')).toHaveText('Dune buggy');
  await expect(game.locator('.car-lock')).toBeHidden();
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

test('after a Toddler Mode race the arrows skip cars for sale', async ({ game }) => {
  await game.locator('#toddler').click();
  await game.keyboard.down('w');
  await runUntilVisible(game, '#menu.toddler-win', 900);
  await game.keyboard.up('w');
  await game.getByRole('button', { name: 'Previous car' }).click();
  await expect(game.locator('.car-name')).toHaveText('Sports car');
});

test.describe('inside CrazyGames', () => {
  test.use({
    viewport: { width: 800, height: 450 },
    extraHTTPHeaders: { referer: 'https://www.crazygames.com/game/coast-run' },
  });

  test('there is no Toddler Mode, no tiny text and no other server', async ({ game }) => {
    await expect(game.locator('#toddler')).toBeHidden();
    const small = await game.locator('body').evaluate((body) =>
      [...body.querySelectorAll('*')]
        .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
        .filter((el) => Number.parseFloat(getComputedStyle(el).fontSize) < 11)
        .map((el) => el.outerHTML),
    );
    expect(small).toEqual([]);
    const font = await game.evaluate(() => document.fonts.load("20px 'Racing Sans One'"));
    expect(font.length).toBeGreaterThan(0);

    await game.keyboard.press('Space');
    await runUntilVisible(game, '#menu');
    await expect(game.locator('#toddler')).toBeHidden();
  });
});
