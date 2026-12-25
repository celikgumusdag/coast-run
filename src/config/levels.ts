export type LevelName = 'easy' | 'medium' | 'hard';

/** Cars on the road, and the shares of them that weave or cut in. */
export interface Level {
  readonly cars: number;
  readonly weave: number;
  readonly cut: number;
}

export const LEVELS: Readonly<Record<LevelName, Level>> = Object.freeze({
  easy: Object.freeze({ cars: 9, weave: 0, cut: 0 }),
  medium: Object.freeze({ cars: 14, weave: 0.35, cut: 0 }),
  hard: Object.freeze({ cars: 18, weave: 0.2, cut: 0.3 }),
});

/** Toddler Mode: traffic toughens with the kilometres driven. */
export const TODDLER_STAGES: readonly (readonly [fromKm: number, level: LevelName])[] = [
  [0, 'easy'],
  [3, 'medium'],
  [6, 'hard'],
];

export const isLevelName = (value: unknown): value is LevelName =>
  typeof value === 'string' && Object.hasOwn(LEVELS, value);
