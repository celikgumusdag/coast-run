// Traffic colors. The one closest to the player's car is left out.
export const PAINTS = [
  ['#ffd23f', 'Yellow'],
  ['#e3132c', 'Red'],
  ['#ff7a1a', 'Orange'],
  ['#2f6bff', 'Blue'],
  ['#8ee03a', 'Lime green'],
  ['#ff4fa3', 'Pink'],
  ['#1b1b22', 'Black'],
];

export const CONFIG = Object.freeze({
  SEG: 200,
  ROAD: 1200,
  CAM: 1000,
  DEPTH: 0.84,
  DRAW: 140,
  MAX_SPEED: 12000,
  METERS_PER_UNIT: 154,
  CHECKPOINT_METERS: 1500,
  CHECKPOINT_COUNT: 4,
  INITIAL_TIME: 30,
  // Extra time for driving over the marker halfway to each checkpoint,
  // and how far from the road's middle still counts.
  MARKER_BONUS: 10,
  MARKER_HALF_WIDTH: 0.33,
  CHECKPOINT_BONUS: 30,
  CRASH_PENALTY: 1,
  // Per difficulty: cars on the road, then the share of them that
  // wander between lanes (weave) or swerve into the player's path (cut).
  // Seconds without a tap or key before Toddler Mode starts by itself.
  TODDLER_AUTO_START: 5,
  // Toddler Mode: traffic toughens with the distance driven, up to the finish.
  TODDLER_STAGES: Object.freeze([[0, 'easy'], [3, 'medium'], [6, 'hard']]),
  TODDLER_FINISH_KM: 10,
  LEVELS: Object.freeze({
    easy: Object.freeze({ cars: 9, weave: 0, cut: 0 }),
    medium: Object.freeze({ cars: 14, weave: 0.35, cut: 0 }),
    hard: Object.freeze({ cars: 18, weave: 0.2, cut: 0.3 }),
  }),
  STORAGE_KEYS: Object.freeze({
    BEST_KM: 'coast-best',
    FASTEST_TIME: 'coast-time',
    CAR: 'coast-car',
    LEVEL: 'coast-level',
  }),
});

export const CHECKPOINT_DIST = CONFIG.CHECKPOINT_METERS * CONFIG.METERS_PER_UNIT;
export const FINISH_DIST = CHECKPOINT_DIST * CONFIG.CHECKPOINT_COUNT;
export const MARKER_OFFSET = CHECKPOINT_DIST / 2;
export const PLAYER_Z = CONFIG.CAM * CONFIG.DEPTH;

// Same query the stylesheet uses to hide the keyboard help.
export const TOUCH_SCREEN = matchMedia('(hover: none) and (pointer: coarse)').matches;
