import type { Game } from '../app/Game';
import type { HudReadout } from '../ui/Hud';

/** State pattern: what a frame and a button press mean depends on the screen. */
export abstract class GameState {
  abstract readonly phase: HudReadout['phase'];

  constructor(protected readonly game: Game) {}

  /** Outside a race only the Toddler Mode countdown moves. */
  update(dt: number): void {
    this.game.tickCountdown(dt);
  }

  syncSound(): void {
    this.game.sound.silence();
  }

  togglePause(): void {}
  /** The window lost focus. */
  blur(): void {}
  /** A click or tap anywhere. */
  pointerDown(): void {}
}
