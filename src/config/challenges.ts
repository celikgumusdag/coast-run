/** What a finished race is judged by. */
export interface RaceReport {
  readonly won: boolean;
  readonly km: number;
  readonly cash: number;
  readonly crashes: number;
  readonly nosUses: number;
  /** The longest combo. */
  readonly combo: number;
}

export interface Challenge {
  readonly text: string;
  readonly done: (race: RaceReport) => boolean;
}

/** One a day, in turn. Each can be done in a single race, also by a beginner. */
export const CHALLENGES: readonly Challenge[] = [
  { text: 'Collect $400 in one race', done: ({ cash }) => cash >= 400 },
  { text: 'Drive 6 km with at most 3 crashes', done: ({ km, crashes }) => km >= 6 && crashes <= 3 },
  { text: 'Use NOS 8 times in one race', done: ({ nosUses }) => nosUses >= 8 },
  { text: 'Pass the 9 km checkpoint', done: ({ km }) => km >= 9 },
  { text: 'Collect $700 in one race', done: ({ cash }) => cash >= 700 },
  { text: 'Drive 3 km without a crash', done: ({ km, crashes }) => km >= 3 && crashes === 0 },
  { text: 'Make a combo of 3', done: ({ combo }) => combo >= 3 },
  { text: 'Reach the finish line', done: ({ won }) => won },
];

/** Every day in a row pays more, up to a week. */
export const challengeReward = (streak: number): number => 200 + 50 * Math.min(6, streak - 1);
