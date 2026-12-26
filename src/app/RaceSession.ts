import { CHECKPOINT_DIST, CONFIG, MARKER_OFFSET } from '../config/game';

/** The numbers of one race: clock, next targets and how long effects still show. */
export class RaceSession {
  elapsed = 0;
  time: number = CONFIG.INITIAL_TIME;
  /** What a full timer bar stands for. */
  maxTime: number = CONFIG.INITIAL_TIME;
  nextCheckpoint: number = CHECKPOINT_DIST;
  nextMarker: number = MARKER_OFFSET;
  /** A crash knocked the player aside just short of a marker they would have taken. */
  markerSecured = false;
  flash = 0;
  bonusAnim = 0;
  penaltyAnim = 0;
  markerAnim = 0;
  celebrating = false;

  get checkpointsPassed(): number {
    return this.nextCheckpoint / CHECKPOINT_DIST - 1;
  }

  /** Refills the clock and carries on towards the next checkpoint after `position`. */
  continueFrom(position: number): void {
    this.time = this.maxTime = CONFIG.INITIAL_TIME;
    this.flash = this.bonusAnim = this.penaltyAnim = this.markerAnim = 0;
    this.nextCheckpoint = (Math.floor(position / CHECKPOINT_DIST) + 1) * CHECKPOINT_DIST;
  }
}
