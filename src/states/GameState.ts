import type { Game } from '../app/Game';
import type { HudReadout } from '../ui/Hud';

/** State pattern: what a frame and a button press mean depends on the screen. */
export abstract class GameState {
  abstract readonly phase: HudReadout['phase'];

  constructor(protected readonly game: Game) {}

  update(_dt: number): void {}

  syncSound(): void {
    this.game.sound.silence();
  }

  togglePause(): void {}
  /** The window lost focus. */
  blur(): void {}
  /** A click or tap anywhere. */
  pointerDown(): void {}
}
