export type LevelName = 'easy' | 'medium' | 'hard';

/** Cars on the road, and the shares of them that weave or cut in. */
export interface Level {
  readonly cars: number;
  readonly weave: number;
  readonly cut: number;
  /** Seconds a checkpoint adds to the clock. */
  readonly bonus: number;
}

export const LEVELS: Readonly<Record<LevelName, Level>> = Object.freeze({
  easy: Object.freeze({ cars: 9, weave: 0, cut: 0, bonus: 60 }),
  medium: Object.freeze({ cars: 14, weave: 0.35, cut: 0, bonus: 70 }),
  hard: Object.freeze({ cars: 18, weave: 0.2, cut: 0.3, bonus: 70 }),
});

export const isLevelName = (value: unknown): value is LevelName =>
  typeof value === 'string' && Object.hasOwn(LEVELS, value);
