/**
 * CrazyGames: progress is saved with the player's account there, the site can mute the game, and
 * it hears when someone is playing. Anywhere else nothing is downloaded and nothing changes.
 */
const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
/** A portal that doesn't answer must not keep the player waiting. */
const PATIENCE = 9000;

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;
interface Settings {
  readonly muteAudio?: boolean;
}
interface Sdk {
  init(): Promise<void>;
  readonly environment: string;
  readonly data: KeyValueStore;
  readonly game: {
    readonly settings?: Settings;
    addSettingsChangeListener(listener: (settings: Settings) => void): void;
    gameplayStart(): void;
    gameplayStop(): void;
    loadingStart(): void;
    loadingStop(): void;
    happytime(): void;
  };
}
type Signal = 'gameplayStart' | 'gameplayStop' | 'loadingStart' | 'loadingStop' | 'happytime';

export interface Portal {
  readonly store: () => KeyValueStore;
  tell(signal: Signal): void;
  /** Calls back at once, and whenever the site's own sound button is used. */
  onMute(listener: (muted: boolean) => void): void;
}

const NO_PORTAL: Portal = { store: () => localStorage, tell: () => {}, onMute: () => {} };

export const isPortal = (
  { hostname, search }: Pick<Location, 'hostname' | 'search'>,
  referrer = '',
) => {
  const known = /(^|\.)crazygames\.[a-z.]+$/;
  if (known.test(hostname) || new URLSearchParams(search).get('useLocalSdk') === 'true')
    return true;
  try {
    return known.test(new URL(referrer).hostname);
  } catch {
    return false;
  }
};

export function portalOf(sdk: Sdk): Portal {
  const attempt = (action: () => void) => {
    try {
      action();
    } catch {
      // The game goes on without the portal.
    }
  };
  let store: KeyValueStore | null = null;
  attempt(() => {
    // Throws when progress saving was not switched on in the submission form.
    sdk.data.getItem('coast-money');
    store = sdk.data;
  });
  return {
    store: () => store ?? localStorage,
    tell: (signal) => attempt(() => sdk.game[signal]()),
    onMute: (listener) =>
      attempt(() => {
        listener(Boolean(sdk.game.settings?.muteAudio));
        sdk.game.addSettingsChangeListener(({ muteAudio }) => listener(Boolean(muteAudio)));
      }),
  };
}

async function load(): Promise<Portal> {
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SDK_URL;
    script.onload = resolve;
    script.onerror = reject;
    // The error stops here: index.html would take it for a failed download of the game.
    script.dataset.optional = '';
    document.head.append(script);
  });
  const sdk = (window as Window & { CrazyGames?: { SDK: Sdk } }).CrazyGames?.SDK;
  if (!sdk) return NO_PORTAL;
  await sdk.init();
  return ['crazygames', 'local'].includes(sdk.environment) ? portalOf(sdk) : NO_PORTAL;
}

export async function connectPortal(): Promise<Portal> {
  const tooLate = new Promise<Portal>((resolve) => setTimeout(resolve, PATIENCE, NO_PORTAL));
  return Promise.race([load().catch(() => NO_PORTAL), tooLate]);
}
