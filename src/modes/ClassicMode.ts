import type { RaceSession } from '../app/RaceSession';
import { CHECKPOINT_DIST, CONFIG, FINISH_DIST } from '../config/game';
import type { PlayerCar } from '../entities/PlayerCar';
import { GameMode } from './GameMode';

/** The time attack: beat the clock to 6 km. */
export class ClassicMode extends GameMode {
  readonly endless = false;
  readonly finish = FINISH_DIST;

  protected override penalize(session: RaceSession): void {
    session.time -= CONFIG.CRASH_PENALTY;
    session.penaltyAnim = 1;
  }

  protected override holdMarker(session: RaceSession, x: number, cursor: number): void {
    const close = session.nextMarker - cursor <= CONFIG.MARKER_CRASH_GRACE;
    if (close && Math.abs(x) < CONFIG.MARKER_HALF_WIDTH) session.markerSecured = true;
  }

  protected override collectMarker(session: RaceSession, player: PlayerCar, cursor: number): void {
    if (cursor < session.nextMarker) return;
    session.nextMarker += CHECKPOINT_DIST;
    // One chance only: the car has to be in the middle as it crosses, unless a
    // crash just threw it out of there.
    const secured = session.markerSecured;
    session.markerSecured = false;
    if (!secured && Math.abs(player.x) >= CONFIG.MARKER_HALF_WIDTH) return;
    session.time += CONFIG.MARKER_BONUS;
    session.maxTime = Math.max(session.time, session.maxTime);
    session.markerAnim = 1;
    session.bonusAnim = 0.9;
  }

  protected override rewardCheckpoint(session: RaceSession): void {
    session.time += CONFIG.CHECKPOINT_BONUS;
  }

  protected override tickClock(session: RaceSession, dt: number): void {
    session.time -= dt;
  }
}
