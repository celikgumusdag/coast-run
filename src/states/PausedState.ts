import { GameState } from './GameState';

export class PausedState extends GameState {
  readonly phase = 'paused';

  override togglePause(): void {
    this.game.resume();
  }
}
