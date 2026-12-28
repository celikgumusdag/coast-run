import type { CarId } from '../rendering/cars';
import type { LevelName } from './levels';

/** What one coin on the road is worth, in dollars. */
export const COIN_VALUE = 10;

/** Squeezing past another car. */
export const CLOSE_PASS = 20;

/** Reaching the finish line in a race against the clock. */
export const PRIZES: Readonly<Record<LevelName, number>> = Object.freeze({
  easy: 100,
  medium: 200,
  hard: 300,
});

/** Cars that cost nothing are there from the start. */
export const PRICES: Readonly<Record<CarId, number>> = Object.freeze({
  muscle: 0,
  formula: 0,
  supercar: 0,
  buggy: 500,
  pickup: 1000,
  beetle: 1500,
  van: 2500,
  offroad: 3500,
  cyber: 5000,
  patrol: 7000,
});

export const dollars = (amount: number): string => `$${amount.toLocaleString('en')}`;
