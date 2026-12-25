import type { KeyGuide } from '../ui/KeyGuide';
import type { GameCommands } from './GameCommands';
import type { Control, InputState } from './InputState';
import { KeyboardControls } from './KeyboardControls';
import { bindTouchPad } from './TouchPad';

/** Merges keyboard and touch into one input state. */
export class InputController implements InputState {
  readonly keys: Partial<Record<Control, boolean>> = {};
  touch = false;

  constructor(
    private readonly pad: HTMLElement,
    private readonly guide: KeyGuide,
  ) {}

  /** Starts listening. Separate from the constructor because the game needs this object first. */
  bind(game: GameCommands): void {
    new KeyboardControls(this.keys, this.guide, game);

    addEventListener('blur', () => {
      this.clear();
      game.blur();
    });

    addEventListener('pointerdown', (e) => {
      const finger = e.pointerType === 'touch';
      if (finger) this.touch = true;
      game.pointerDown();
      if (finger && game.isPlaying()) this.pad.hidden = false;
    });

    bindTouchPad(this.pad, this.keys);
  }

  clear(): void {
    for (const control of Object.keys(this.keys) as Control[]) this.keys[control] = false;
    this.guide.sync(this.keys);
  }
}
