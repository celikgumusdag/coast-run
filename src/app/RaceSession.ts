import { CHECKPOINT_DIST, CONFIG, MARKER_OFFSET } from '../config/game';
import { LEVELS } from '../config/levels';
import { Combo } from './Combo';

/** The numbers of one race: clock, next targets and how long effects still show. */
export class RaceSession {
  constructor(
    /** Seconds every checkpoint adds; easier traffic comes with less time. */
    readonly checkpointBonus: number = LEVELS.easy.bonus,
  ) {}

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
  readonly combo = new Combo();
  /** The latest drift or close pass, "Drift! +$10", and how long it still shows, from 1 to 0. */
  feat = '';
  featAnim = 0;
  /** The part of `cash` that is safe in the garage. */
  banked = 0;
  crashes = 0;
  nosUses = 0;

  get checkpointsPassed(): number {
    return this.nextCheckpoint / CHECKPOINT_DIST - 1;
  }
}
