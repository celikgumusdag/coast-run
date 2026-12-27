import type { CarId } from '../../rendering/cars';

/** One cylinder: when it fires, and the way its exhaust pulse takes. */
export interface Cylinder {
  /** Crank angle of its firing within the two turns (720°) of a four-stroke cycle. */
  at: number;
  /** Which of the two exhaust pipes it blows into. */
  side: 0 | 1;
  /** Length of its own header pipe (m). Unequal ones shift the pulses: the boxer rumble. */
  header?: number;
}

interface Common {
  /** Evens out how loud the cars seem. */
  volume: number;
  /** Police wail on top of the engine. */
  siren?: boolean;
}

export interface Gearbox {
  /** Speed at the red line in each gear, as a share of the car's top speed. */
  gears: readonly number[];
  idle: number;
  redline: number;
  /** Seconds a gear change takes. */
  shift: number;
  /** How quickly the revs follow; a light racing engine is quick, a diesel is slow. */
  response: number;
}

/** A piston engine, described by what one would find under the hood. */
export interface CombustionProfile extends Gearbox, Common {
  kind: 'combustion';
  cylinders: readonly Cylinder[];
  /** Milliseconds in which an exhaust pulse dies away: longer for big cylinders. */
  pulse: number;
  /** Left and right exhaust pipe (m), and how strongly their ends reflect. */
  pipes: readonly [number, number];
  reflection: number;
  /** 0: open pipes, 1: a quiet family car. */
  muffler: number;
  /** How long the exhaust system rings (ms until 30 dB softer). */
  ring: number;
  /** Uneven running from one firing to the next: a lumpy camshaft, an old carburettor. */
  lumpy: number;
  /** Hiss of the gas in the pulses. */
  breath: number;
  /** Induction roar: [level, pitch of the air box in Hz]. */
  intake: readonly [number, number];
  /** Overdrive of the whole sound. */
  drive: number;
  /** Clatter of valves and tappets. */
  valves?: number;
  /** Hard diesel combustion. */
  knock?: number;
  /** Pops in the exhaust when the gas is released, per second. */
  pops?: number;
  /** Turbocharger: whistle, and a sigh when the gas is released. */
  turbo?: number;
  /** A resonance in the tail pipe tips: [level, Hz]. */
  tips?: readonly [number, number];
  /** Cooling fan on the crankshaft. */
  fan?: number;
  /** Straight-cut racing gears. */
  gearWhine?: number;
}

export interface ElectricProfile extends Gearbox, Common {
  kind: 'electric';
}

export type EngineProfile = CombustionProfile | ElectricProfile;

/** Cylinders in firing order, evenly spaced, with the side each one blows into. */
const even = (sides: string): Cylinder[] =>
  [...sides].map((side, i) => ({ at: (720 / sides.length) * i, side: side === 'L' ? 0 : 1 }));

/** Gears spaced so that each change drops the revs by the same share. */
const gears = (count: number, first: number): number[] =>
  Array.from({ length: count }, (_, i) => first * (1.04 / first) ** (i / (count - 1)));

/**
 * Every car has the engine its looks promise. The game's cars are not real models; the
 * figures are typical of the kind of engine named above each one.
 */
export const PROFILES: Readonly<Record<CarId, EngineProfile>> = {
  /** Big-block V8 with a crossplane crank: two pulses in a row on the same side make the burble. */
  muscle: {
    kind: 'combustion',
    cylinders: even('LRLLRLRR'),
    pulse: 4.2,
    pipes: [1.9, 2.25],
    reflection: 0.62,
    muffler: 0.32,
    ring: 80,
    lumpy: 0.3,
    breath: 0.45,
    intake: [0.35, 150],
    drive: 1.7,
    valves: 0.05,
    pops: 5,
    gears: gears(4, 0.38),
    idle: 720,
    redline: 5800,
    shift: 0.2,
    response: 6,
    volume: 0.33,
  },
  /** V10 of the early 2000s, up to 18,000 rpm through open pipes. */
  formula: {
    kind: 'combustion',
    cylinders: even('LRLRLRLRLR'),
    pulse: 0.7,
    pipes: [0.62, 0.66],
    reflection: 0.5,
    muffler: 0,
    ring: 38,
    lumpy: 0.05,
    breath: 0.3,
    intake: [0.3, 900],
    drive: 1.5,
    pops: 14,
    gearWhine: 0.05,
    gears: gears(7, 0.3),
    idle: 4200,
    redline: 17800,
    shift: 0.045,
    response: 16,
    volume: 0.45,
  },
  /** Italian V8 with a flat-plane crank: like two screaming four-cylinders. */
  supercar: {
    kind: 'combustion',
    cylinders: even('LRLRLRLR'),
    pulse: 1.5,
    pipes: [1.05, 1.16],
    reflection: 0.6,
    muffler: 0.1,
    ring: 55,
    lumpy: 0.09,
    breath: 0.35,
    intake: [0.4, 420],
    drive: 1.6,
    valves: 0.02,
    pops: 11,
    gears: gears(6, 0.33),
    idle: 1050,
    redline: 8700,
    shift: 0.08,
    response: 11,
    volume: 0.39,
  },
  /** Parallel twin of a modern sand buggy; its 270° crank gives the galloping beat. */
  buggy: {
    kind: 'combustion',
    cylinders: [
      { at: 0, side: 0 },
      { at: 270, side: 0 },
    ],
    pulse: 2.6,
    pipes: [0.8, 0.8],
    reflection: 0.55,
    muffler: 0.12,
    ring: 45,
    lumpy: 0.2,
    breath: 0.6,
    intake: [0.6, 260],
    drive: 2,
    valves: 0.09,
    pops: 7,
    gearWhine: 0.05,
    gears: gears(3, 0.46),
    idle: 1250,
    redline: 8300,
    shift: 0.16,
    response: 10,
    volume: 0.38,
  },
  /** Six-cylinder turbo diesel: slow, heavy and clattering. */
  pickup: {
    kind: 'combustion',
    cylinders: even('LLLLLL'),
    pulse: 4.6,
    pipes: [2.6, 2.6],
    reflection: 0.5,
    muffler: 0.5,
    ring: 70,
    lumpy: 0.1,
    breath: 0.5,
    intake: [0.25, 180],
    drive: 1.5,
    valves: 0.06,
    knock: 0.55,
    turbo: 0.09,
    gears: gears(5, 0.3),
    idle: 680,
    redline: 3300,
    shift: 0.26,
    response: 5,
    volume: 0.38,
  },
  /** Air-cooled flat four; the thin tail pipe tips chirp with every pulse. */
  beetle: {
    kind: 'combustion',
    cylinders: even('LLRR'),
    pulse: 3,
    pipes: [0.95, 1.05],
    reflection: 0.5,
    muffler: 0.42,
    ring: 42,
    lumpy: 0.24,
    breath: 0.5,
    intake: [0.2, 330],
    drive: 1.4,
    valves: 0.16,
    tips: [0.75, 1850],
    fan: 0.06,
    pops: 2,
    gears: gears(4, 0.34),
    idle: 850,
    redline: 4700,
    shift: 0.24,
    response: 7,
    volume: 0.4,
  },
  /** Old bus with a water-cooled boxer; unequal headers make it rumble off the beat. */
  van: {
    kind: 'combustion',
    cylinders: [
      { at: 0, side: 0, header: 0.35 },
      { at: 180, side: 0, header: 1.15 },
      { at: 360, side: 0, header: 0.4 },
      { at: 540, side: 0, header: 1.25 },
    ],
    pulse: 4,
    pipes: [2.3, 2.3],
    reflection: 0.62,
    muffler: 0.36,
    ring: 85,
    lumpy: 0.22,
    breath: 0.45,
    intake: [0.3, 200],
    drive: 1.6,
    valves: 0.07,
    pops: 2,
    gears: gears(4, 0.36),
    idle: 800,
    redline: 5000,
    shift: 0.24,
    response: 6,
    volume: 0.36,
  },
  /** Straight six of a classic 4x4: an even growl, a large air box and a whining transfer case. */
  offroad: {
    kind: 'combustion',
    cylinders: even('LLLLLL'),
    pulse: 3.2,
    pipes: [1.6, 1.6],
    reflection: 0.66,
    muffler: 0.24,
    ring: 65,
    lumpy: 0.14,
    breath: 0.45,
    intake: [0.65, 130],
    drive: 1.8,
    valves: 0.05,
    pops: 3,
    gearWhine: 0.09,
    gears: gears(5, 0.3),
    idle: 700,
    redline: 5200,
    shift: 0.2,
    response: 7,
    volume: 0.36,
  },
  /** No pistons: motor and reduction gear sing, the inverter hums. */
  cyber: {
    kind: 'electric',
    gears: [1.02],
    idle: 0,
    redline: 9000,
    shift: 0,
    response: 14,
    volume: 0.24,
  },
  /** Twin-turbo V6 of a police interceptor. The siren is separate. */
  patrol: {
    kind: 'combustion',
    cylinders: even('LRLRLR'),
    pulse: 2.4,
    pipes: [1.35, 1.6],
    reflection: 0.55,
    muffler: 0.3,
    ring: 60,
    lumpy: 0.1,
    breath: 0.4,
    intake: [0.45, 240],
    drive: 1.5,
    valves: 0.02,
    turbo: 0.11,
    pops: 6,
    gears: gears(6, 0.27),
    idle: 720,
    redline: 6400,
    shift: 0.11,
    response: 8,
    siren: true,
    volume: 0.3,
  },
};
