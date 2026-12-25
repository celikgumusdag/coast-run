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
  INITIAL_TIME: 45,
  CHECKPOINT_BONUS: 25,
  CRASH_PENALTY: 1,
  // Per difficulty: cars on the road, then the share of them that
  // wander between lanes (weave) or swerve into the player's path (cut).
  LEVELS: Object.freeze({
    easy: Object.freeze({ cars: 9, weave: 0, cut: 0 }),
    medium: Object.freeze({ cars: 14, weave: 0.35, cut: 0 }),
    hard: Object.freeze({ cars: 18, weave: 0.2, cut: 0.3 }),
  }),
  STORAGE_KEYS: Object.freeze({
    BEST_KM: 'coast-best',
    FASTEST_TIME: 'coast-time',
    PAINT: 'coast-color',
    LEVEL: 'coast-level',
  }),
  TRAFFIC_COLORS: Object.freeze(['#9aa5b1', '#4ecdc4', '#b983ff', '#f4f4f8']),
});

export const CHECKPOINT_DIST = CONFIG.CHECKPOINT_METERS * CONFIG.METERS_PER_UNIT;
export const FINISH_DIST = CHECKPOINT_DIST * CONFIG.CHECKPOINT_COUNT;
export const PLAYER_Z = CONFIG.CAM * CONFIG.DEPTH;

// Same query the stylesheet uses to hide the keyboard help.
export const TOUCH_SCREEN = matchMedia('(hover: none) and (pointer: coarse)').matches;
