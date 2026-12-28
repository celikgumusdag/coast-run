import type { RaceSession } from '../app/RaceSession';
import { CHECKPOINT_DIST, CONFIG, PLAYER_Z } from '../config/game';
import type { PlayerCar } from '../entities/PlayerCar';
import type { Track } from '../entities/Track';
import type { TrafficManager } from '../entities/traffic/TrafficManager';
import type { InputState } from '../input/InputState';

export interface World {
  readonly player: PlayerCar;
  readonly track: Track;
  readonly traffic: TrafficManager;
  readonly input: InputState;
  readonly onCrash: () => void;
}

export type Outcome = 'won' | 'lost' | null;

/**
 * The rules of a race. `step` is the fixed order of a frame (Template Method);
 * the hooks are where the modes differ.
 */
export abstract class GameMode {
  /** No clock: nothing to lose and nothing to record. */
  abstract readonly endless: boolean;
  /** Distance of the finish line. */
  abstract readonly finish: number;

  step(dt: number, session: RaceSession, world: World): Outcome {
    const { player, track, traffic, input } = world;

    player.update(dt, input, track);
    session.penaltyAnim = Math.max(0, session.penaltyAnim - dt);
    const lineX = player.x;
    if (traffic.update(dt, player)) {
      world.onCrash();
      this.penalize(session);
      this.holdMarker(session, lineX, player.pos + PLAYER_Z);
    }
    session.elapsed += dt;
    session.cashAnim = Math.max(0, session.cashAnim - dt * 1.3);
    session.closeAnim = Math.max(0, session.closeAnim - dt * 1.4);
    this.directTraffic(world);

    const cursor = player.pos + PLAYER_Z;
    if (cursor >= this.finish) return 'won';

    session.markerAnim = Math.max(0, session.markerAnim - dt);
    this.collectMarker(session, player, cursor);

    if (cursor >= session.nextCheckpoint) {
      session.nextCheckpoint += CHECKPOINT_DIST;
      this.rewardCheckpoint(session);
      session.maxTime = Math.max(session.time, CONFIG.INITIAL_TIME);
      session.flash = 1.6;
      session.bonusAnim = 0.9;
    }

    this.tickClock(session, dt);
    session.flash -= dt;
    session.bonusAnim = Math.max(0, session.bonusAnim - dt);

    if (session.time > 0) return null;
    session.time = 0;
    return 'lost';
  }

  protected penalize(_session: RaceSession): void {}
  /** `x` and `cursor` are where the player was when they crashed, before the bump. */
  protected holdMarker(_session: RaceSession, _x: number, _cursor: number): void {}
  protected directTraffic(_world: World): void {}
  protected collectMarker(_session: RaceSession, _player: PlayerCar, _cursor: number): void {}
  protected rewardCheckpoint(_session: RaceSession): void {}
  protected tickClock(_session: RaceSession, _dt: number): void {}
}
