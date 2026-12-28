import { describe, expect, it } from 'vitest';
import { isPortal, portalOf } from '../../src/services/portal';

const at = (hostname: string, search = '') => ({ hostname, search });
const game = {
  addSettingsChangeListener: () => {},
  gameplayStart: () => {},
  gameplayStop: () => {},
  loadingStart: () => {},
  loadingStop: () => {},
  happytime: () => {},
};

describe('portal', () => {
  it('is only looked for on CrazyGames', () => {
    expect(isPortal(at('coast-run.game-files.crazygames.com'))).toBe(true);
    expect(isPortal(at('files.example.com'), 'https://www.crazygames.com/game/x')).toBe(true);
    expect(isPortal(at('localhost', '?useLocalSdk=true'))).toBe(true);
    expect(isPortal(at('celikgumusdag.github.io'), 'https://github.com/')).toBe(false);
    expect(isPortal(at('notcrazygames.com'))).toBe(false);
  });

  it('never breaks the game when a call fails', () => {
    const portal = portalOf({
      init: async () => {},
      environment: 'crazygames',
      data: { getItem: () => null, setItem: () => {} },
      game: {
        ...game,
        gameplayStart: () => {
          throw new Error('disabled');
        },
      },
    });
    expect(() => portal.tell('gameplayStart')).not.toThrow();
  });
});
