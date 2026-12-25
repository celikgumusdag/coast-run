import type { KeyGuide } from '../ui/KeyGuide';
import type { GameCommands } from './GameCommands';
import type { Control } from './InputState';
import { KEY_MAP } from './keymap';

/** Driving keys and the Space, R, M and P shortcuts. */
export class KeyboardControls {
  constructor(
    private readonly keys: Partial<Record<Control, boolean>>,
    private readonly guide: KeyGuide,
    private readonly game: GameCommands,
  ) {
    addEventListener('keydown', (e) => this.keyDown(e));
    addEventListener('keyup', (e) => this.keyUp(e));
  }

  private keyDown(e: KeyboardEvent): void {
    const { game } = this;
    const control = KEY_MAP[e.code];
    if (control && game.isPlaying()) {
      this.keys[control] = true;
      e.preventDefault();
    }

    const command = ['Space', 'KeyP', 'KeyR'].includes(e.code) ? { [e.code]: true } : {};
    this.guide.sync(this.keys, command);

    const shortcut = !e.ctrlKey && !e.metaKey;
    if (e.code === 'Space' && game.isIdle()) {
      e.preventDefault();
      if (!e.repeat) game.start();
    }
    if (e.code === 'KeyR' && !game.isIdle() && shortcut) game.home();
    if (e.code === 'KeyM' && !e.repeat && shortcut) game.toggleMute();
    if (e.code === 'KeyP' && !game.isIdle()) game.togglePause();
  }

  private keyUp(e: KeyboardEvent): void {
    const control = KEY_MAP[e.code];
    if (control) this.keys[control] = false;
    this.guide.sync(this.keys);
  }
}
