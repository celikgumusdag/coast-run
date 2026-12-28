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
  /** Dollars picked up in this race. */
  cash = 0;
  /** The latest pick-ups together, while "+$50" still shows (`cashAnim` from 1 to 0). */
  cashPop = 0;
  cashAnim = 0;
  /** How long "Close!" still shows, from 1 to 0. */
  closeAnim = 0;
  crashes = 0;
  nosUses = 0;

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
