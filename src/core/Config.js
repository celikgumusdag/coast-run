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
  TRAFFIC_COUNT: 9,
  // Cars on the road per difficulty level.
  LEVELS: Object.freeze({ easy: 9, medium: 14, hard: 19 }),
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
