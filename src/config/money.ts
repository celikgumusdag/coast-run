import type { CarId } from '../rendering/cars';
import type { LevelName } from './levels';

/** What one coin on the road is worth, in dollars. */
export const COIN_VALUE = 10;

/** Squeezing past another car. */
export const CLOSE_PASS = 20;

/** A drift that lasts at least this many seconds pays. */
export const DRIFT_PRIZE = 10;
export const DRIFT_SECONDS = 0.8;

/** Drifts and close passes within this many seconds of each other make a combo. */
export const COMBO_SECONDS = 3;
/** Every next part pays this much more, up to `COMBO_TOP` times the usual... */
export const COMBO_STEP = 0.1;
export const COMBO_TOP = 2;
/** ...and some lengths pay a bonus on top. */
export const COMBO_BONUS = Object.freeze({ 3: 20, 5: 50, 10: 150 });

/** For every second left on the clock at the finish. */
export const SECOND_LEFT = 3;

/** Reaching the finish line in a race against the clock. */
export const PRIZES: Readonly<Record<LevelName, number>> = Object.freeze({
  easy: 100,
  medium: 200,
  hard: 300,
});

/** Only the first car is there from the start. */
export const PRICES: Readonly<Record<CarId, number>> = Object.freeze({
  muscle: 0,
  formula: 250,
  supercar: 500,
  buggy: 900,
  pickup: 1400,
  beetle: 2000,
  van: 2800,
  offroad: 3800,
  cyber: 5200,
  patrol: 7000,
});

export const dollars = (amount: number): string => `$${amount.toLocaleString('en')}`;
