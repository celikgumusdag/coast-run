export const LANE_GAP = 0.65;
export const LANES: readonly number[] = [-LANE_GAP, 0, LANE_GAP];

export const nearestLane = (x: number): number =>
  LANES.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));

export const farthestLane = (x: number): number =>
  LANES.reduce((a, b) => (Math.abs(b - x) > Math.abs(a - x) ? b : a));
