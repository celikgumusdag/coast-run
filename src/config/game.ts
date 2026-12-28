/** Tuning values. Distances are world units unless the name says otherwise. */
export const CONFIG = Object.freeze({
  /** Length of one road segment. */
  SEG: 200,
  /** Half the road's width. */
  ROAD: 1200,
  /** Camera height. */
  CAM: 1000,
  /** Camera depth (field of view). */
  DEPTH: 0.84,
  /** Segments drawn ahead of the camera. */
  DRAW: 140,
  MAX_SPEED: 12000,
  METERS_PER_UNIT: 154,
  CHECKPOINT_METERS: 3000,
  /** Four checkpoints, and the finish line at the end of the fifth stretch. */
  STRETCHES: 5,
  INITIAL_TIME: 70,
  /** Extra time for driving over the marker halfway to each checkpoint... */
  MARKER_BONUS: 10,
  /** ...and how far from the road's middle still counts. */
  MARKER_HALF_WIDTH: 0.33,
  /** A crash this close before the marker doesn't cost a driver who was lined up for it. */
  MARKER_CRASH_GRACE: 2000,
  /** Two cars closer than this, and next to each other by less than their width, touch. */
  CAR_LENGTH: 650,
  /** In road half-widths. */
  CAR_WIDTH: 0.34,
  CHECKPOINT_BONUS: 70,
  /** Nitrous: how much faster than its top speed a car goes, and the seconds a bottle takes to fill. */
  NOS_BOOST: 1.3,
  NOS_REFILL: 16,
  /** An empty bottle has to fill this far before it lights again. */
  NOS_MIN: 0.2,
  CRASH_PENALTY: 1,
  /** Seconds without a tap or key before Toddler Mode starts by itself. */
  TODDLER_AUTO_START: 5,
  TODDLER_FINISH_KM: 10,
  /** Farthest from the road's middle in Toddler Mode: all wheels stay in the three lanes. */
  TODDLER_ROAD_LIMIT: 0.55,
  /** Touch buttons stay on screen until this many checkpoints are behind you. */
  PAD_VISIBLE_CHECKPOINTS: 1,
});

export const CHECKPOINT_DIST = CONFIG.CHECKPOINT_METERS * CONFIG.METERS_PER_UNIT;
export const FINISH_DIST = CHECKPOINT_DIST * CONFIG.STRETCHES;
export const MARKER_OFFSET = CHECKPOINT_DIST / 2;
/** Distance between the camera and the player's car. */
export const PLAYER_Z = CONFIG.CAM * CONFIG.DEPTH;
