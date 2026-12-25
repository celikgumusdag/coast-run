import { CONFIG } from '../config/game';
import type { PlayerCar } from '../entities/PlayerCar';
import type { Track } from '../entities/Track';
import type { Point, Viewport } from './Scene';

/** Projects the road ahead of the player, nearest segment first (index 1). */
export function projectRoad(
  player: PlayerCar,
  track: Track,
  { width, height, projectionWidth }: Viewport,
): Point[] {
  const horizon = height / 2;
  const base = (player.pos / CONFIG.SEG) | 0;
  const frac = (player.pos % CONFIG.SEG) / CONFIG.SEG;

  const points: Point[] = [];
  let off = 0;
  let dx = -track.curveAt(base) * frac;

  for (let n = 1; n <= CONFIG.DRAW; n++) {
    const z = (n - frac) * CONFIG.SEG;
    const s = CONFIG.DEPTH / z;
    points[n] = {
      y: horizon + (s * CONFIG.CAM * height) / 2,
      x: width / 2 + (s * (off - player.x * CONFIG.ROAD) * projectionWidth) / 2,
      w: (s * CONFIG.ROAD * projectionWidth) / 2,
    };
    off += dx;
    dx += track.curveAt(base + n);
  }
  return points;
}
