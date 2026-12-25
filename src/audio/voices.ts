import type { CarId } from '../rendering/cars';

/** How one car sounds while driving. */
export interface Voice {
  /** The two oscillators... */
  wave: readonly [OscillatorType, OscillatorType];
  /** ...and the second one's pitch multiple. */
  ratio: number;
  /** Idle pitch (Hz). */
  base: number;
  /** How far the pitch climbs inside one gear (Hz). */
  rev: number;
  /** Number of pitch drops on the way to top speed. */
  gears: number;
  /** Lowpass filter: [at rest, added at top speed]. */
  cut: readonly [number, number];
  volume: number;
  /** Pulsing: [rate at rest, rate added at top speed, depth 0..1]. */
  chug?: readonly [number, number, number];
  /** Level of rasp mixed in. */
  noise?: number;
  /** Turbo or motor whine: [pitch at rest, added at top speed, level]. */
  whistle?: readonly [number, number, number];
  /** Police wail on top of the engine. */
  siren?: boolean;
}

export const VOICES: Readonly<Record<CarId, Voice>> = {
  muscle: {
    wave: ['square', 'sawtooth'],
    ratio: 2.02,
    base: 34,
    rev: 48,
    gears: 4,
    cut: [320, 900],
    chug: [9, 16, 0.7],
    noise: 0.25,
    volume: 1.2,
  },
  formula: {
    wave: ['sawtooth', 'sawtooth'],
    ratio: 2.01,
    base: 170,
    rev: 260,
    gears: 7,
    cut: [1800, 3800],
    volume: 0.7,
  },
  supercar: {
    wave: ['sawtooth', 'square'],
    ratio: 1.5,
    base: 90,
    rev: 140,
    gears: 6,
    cut: [700, 2800],
    volume: 0.7,
  },
  buggy: {
    wave: ['square', 'square'],
    ratio: 1.03,
    base: 72,
    rev: 80,
    gears: 3,
    cut: [800, 1400],
    chug: [18, 22, 0.65],
    noise: 0.5,
    volume: 0.8,
  },
  pickup: {
    wave: ['square', 'triangle'],
    ratio: 0.5,
    base: 46,
    rev: 36,
    gears: 4,
    cut: [500, 700],
    chug: [13, 13, 0.85],
    noise: 0.7,
    volume: 1.1,
  },
  beetle: {
    wave: ['square', 'triangle'],
    ratio: 2,
    base: 58,
    rev: 52,
    gears: 4,
    cut: [550, 700],
    chug: [10, 20, 0.95],
    volume: 1.1,
  },
  van: {
    wave: ['triangle', 'square'],
    ratio: 0.51,
    base: 66,
    rev: 40,
    gears: 3,
    cut: [420, 500],
    chug: [6, 8, 0.6],
    noise: 0.15,
    volume: 1.1,
  },
  offroad: {
    wave: ['sawtooth', 'sawtooth'],
    ratio: 1.01,
    base: 48,
    rev: 58,
    gears: 5,
    cut: [450, 1100],
    noise: 0.45,
    whistle: [900, 2200, 0.16],
    volume: 1,
  },
  cyber: {
    wave: ['sine', 'triangle'],
    ratio: 2.005,
    base: 150,
    rev: 900,
    gears: 1,
    cut: [3000, 3000],
    whistle: [700, 2600, 0.12],
    volume: 0.9,
  },
  patrol: {
    wave: ['sawtooth', 'square'],
    ratio: 0.5,
    base: 62,
    rev: 70,
    gears: 4,
    cut: [380, 800],
    siren: true,
    volume: 0.7,
  },
};
