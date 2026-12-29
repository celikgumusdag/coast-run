import { expect, reload, runUntilVisible, test } from './fixtures';

test('picks a car and a difficulty and remembers both', async ({ game }) => {
  await game.evaluate(() => localStorage.setItem('coast-money', '250'));
  await reload(game);
  await game.getByRole('button', { name: 'Next car' }).click();
  await game.locator('.car-buy').click();
  await game.locator('input[value=hard]').check();
  await expect(game.locator('.car-name')).toHaveText('Formula');
  await reload(game);
  await expect(game.locator('.car-name')).toHaveText('Formula');
  await expect(game.locator('input[value=hard]')).toBeChecked();
});

test('races, pauses and returns to the menu from the keyboard', async ({ game }) => {
  await game.keyboard.press('Space');
  await expect(game.locator('#menu')).toBeHidden();
  await game.keyboard.down('w');
  await game.clock.runFor(3000);
  await expect(game.locator('#spd')).not.toHaveText('0 km/h');

  await game.keyboard.press('p');
  const frozen = await game.locator('#time').textContent();
  await game.clock.runFor(2000);
  await expect(game.locator('#time')).toHaveText(frozen ?? '');

  // The same panel as on a phone, and a click beside its buttons does not race on.
  await expect(game.locator('#menu h1')).toHaveText('Paused');
  await game.mouse.click(5, 5);
  await expect(game.locator('#menu')).toBeVisible();
  await game.locator('#resume').click();
  await expect(game.locator('#menu')).toBeHidden();

  await game.locator('#again').click();
  await expect(game.locator('#again')).toBeHidden();
  await game.keyboard.press('p');
  await game.clock.runFor(1000);
  await expect(game.locator('#time')).not.toHaveText(frozen ?? '');

  await game.keyboard.press('r');
  await expect(game.locator('#go')).toHaveText('Start Race');
});

test('ends when the clock runs out', async ({ game }) => {
  await game.keyboard.press('Space');
  await runUntilVisible(game, '#menu');
  await expect(game.locator('#menu h1')).toHaveText('Time is Up');
  await game.clock.runFor(8000);
  await expect(game.locator('#menu')).toBeVisible(); // nothing starts by itself
});
