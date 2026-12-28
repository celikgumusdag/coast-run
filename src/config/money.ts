import type { CarId } from '../rendering/cars';
import type { LevelName } from './levels';

/** What one coin on the road is worth, in dollars. */
export const COIN_VALUE = 10;

/** Squeezing past another car. */
export const CLOSE_PASS = 20;

/** A drift that lasts at least this many seconds pays. */
export const DRIFT_PRIZE = 10;
export const DRIFT_SECONDS = 0.8;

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
