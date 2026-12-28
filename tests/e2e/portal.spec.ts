import { expect, test } from '@playwright/test';
import { skipDrawing } from './fixtures';

/** Stands in for the CrazyGames SDK and writes down what the game does with it. */
const SDK = `(() => {
  const saved = JSON.parse(sessionStorage.getItem('account') ?? '{"coast-money":"300"}');
  const calls = (window.calls = []);
  const note = (name) => () => void calls.push(name);
  window.CrazyGames = { SDK: {
    environment: 'uninitialized',
    async init() { this.environment = 'local'; },
    data: {
      getItem: (key) => saved[key] ?? null,
      setItem: (key, value) => { saved[key] = value; sessionStorage.setItem('account', JSON.stringify(saved)); },
    },
    game: {
      settings: { muteAudio: true },
      addSettingsChangeListener: note('listening'),
      loadingStart: note('loadingStart'), loadingStop: note('loadingStop'),
      gameplayStart: note('gameplayStart'), gameplayStop: note('gameplayStop'), happytime: note('happytime'),
    },
  } };
})();`;

test('on CrazyGames progress lives in the account and the site hears about races', async ({
  page,
}) => {
  await page.addInitScript(skipDrawing);
  await page.route('https://sdk.crazygames.com/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: SDK }),
  );
  const ready = () => expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 });
  await page.goto('/?useLocalSdk=true');
  await ready();
  await expect(page.locator('#money')).toHaveText('$300');
  await page.getByRole('button', { name: 'Next car' }).click();
  await page.locator('.car-buy').click();
  await expect(page.locator('#money')).toHaveText('$50');
  await page.reload();
  await ready();
  await expect(page.locator('#money')).toHaveText('$50');
  await expect(page.locator('.car-name')).toHaveText('Formula');
  expect(await page.evaluate(() => localStorage.getItem('coast-money'))).toBeNull();

  await page.keyboard.press('Space');
  await expect(page.locator('#menu')).toBeHidden();
  await page.keyboard.press('r');
  await expect(page.locator('#menu')).toBeVisible();
  const calls = await page.evaluate(() => (window as unknown as { calls: string[] }).calls);
  expect(calls).toEqual([
    'loadingStart',
    'listening',
    'loadingStop',
    'gameplayStart',
    'gameplayStop',
  ]);
});

test('the game starts without the SDK when it cannot be reached', async ({ page }) => {
  await page.addInitScript(skipDrawing);
  await page.route('https://sdk.crazygames.com/**', (route) => route.abort());
  await page.goto('/?useLocalSdk=true');
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('#money')).toHaveText('$0');
});
