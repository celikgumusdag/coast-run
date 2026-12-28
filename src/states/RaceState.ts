import { GameState } from './GameState';

export class RaceState extends GameState {
  readonly phase = 'race';

  override update(dt: number): void {
    this.game.drive(dt);
  }

  override syncSound(): void {
    const { player, input, sound, touch } = this.game;
    sound.update({
      car: player.car.id,
      speed: player.speed,
      gas: Boolean(input.keys.up) || touch || player.burning,
      burning: player.burning,
      drifting: player.drifting,
    });
  }

  override togglePause(): void {
    this.game.pause();
  }

  override blur(): void {
    this.game.pause();
  }
}
