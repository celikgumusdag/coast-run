/** What sets the cars apart. Bars in the garage run from 0 to 5. */
export interface Stats {
  /** Speed limit in km/h; nitrous goes beyond it. */
  readonly speed: number;
  readonly acceleration: number;
  readonly grip: number;
  /** How much speed survives a crash: the first car all but stops. */
  readonly strength: number;
  readonly nos: number;
}

/** In the order of the garage: every next car has a higher speed limit and takes a crash better. */
export const STATS = {
  muscle: { speed: 240, acceleration: 3, grip: 2, strength: 0.5, nos: 2 },
  formula: { speed: 250, acceleration: 2, grip: 3, strength: 1, nos: 1 },
  supercar: { speed: 260, acceleration: 3, grip: 3, strength: 1.5, nos: 1 },
  buggy: { speed: 270, acceleration: 4, grip: 3, strength: 2, nos: 2 },
  pickup: { speed: 280, acceleration: 3, grip: 2, strength: 2.5, nos: 4 },
  beetle: { speed: 290, acceleration: 3, grip: 5, strength: 3, nos: 2 },
  van: { speed: 300, acceleration: 3, grip: 4, strength: 3.5, nos: 4 },
  offroad: { speed: 310, acceleration: 5, grip: 5, strength: 4, nos: 3 },
  cyber: { speed: 325, acceleration: 5, grip: 4, strength: 4.5, nos: 4 },
  patrol: { speed: 340, acceleration: 5, grip: 4, strength: 5, nos: 5 },
} as const satisfies Record<string, Stats>;

export const BARS = [
  ['acceleration', 'Boost'],
  ['grip', 'Grip'],
  ['strength', 'Strength'],
  ['nos', 'NOS'],
] as const satisfies readonly (readonly [keyof Stats, string])[];

/** The km/h that go with `CONFIG.MAX_SPEED`. */
export const REFERENCE_KMH = 280;

/** What the stats mean on the road. */
export interface Handling {
  /** Share of `CONFIG.MAX_SPEED`. */
  readonly topSpeed: number;
  readonly acceleration: number;
  readonly steering: number;
  /** Share of the speed left after a crash. */
  readonly crashSpeed: number;
  /** Seconds a full bottle lasts. */
  readonly nosSeconds: number;
}

export const handling = ({ speed, acceleration, grip, strength, nos }: Stats): Handling => ({
  topSpeed: speed / REFERENCE_KMH,
  acceleration: 0.7 + acceleration * 0.1,
  steering: 0.79 + grip * 0.07,
  crashSpeed: 0.02 + strength * 0.136,
  nosSeconds: 1.2 + nos * 0.4,
});
