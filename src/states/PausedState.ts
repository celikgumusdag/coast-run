import { GameState } from './GameState';

export class PausedState extends GameState {
  readonly phase = 'paused';

  override togglePause(): void {
    this.game.resume();
  }

  override pointerDown(): void {
    // On touch screens only the Resume button continues the race.
    if (!this.game.touchScreen) this.game.resume();
  }
}
