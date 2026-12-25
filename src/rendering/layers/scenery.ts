import { hash, poly } from '../canvas';
import type { Point } from '../Scene';

const GRASS = ['#2f6a2a', '#78ad3e', '#4f9436', '#a3b85a'];

/** Tufts of grass on both verges of one segment. */
export function drawGrass(
  ctx: CanvasRenderingContext2D,
  a: Point,
  b: Point,
  segment: number,
  width: number,
): void {
  for (let k = 0; k < 14; k++) {
    const r = hash(segment * 31 + k);
    const t = hash(segment * 17 + k * 7);
    const mix = (p: keyof Point) => a[p] + (b[p] - a[p]) * t;
    const gx = mix('x') + mix('w') * (k % 2 ? 1 : -1) * (1.2 + r * r * 3.5);
    const gy = mix('y');
    const s = mix('w') * (0.03 + hash(segment + k * 13) * 0.045);
    if (gx < -s || gx > width + s) continue;
    // Most indexes fall outside the list, leaving those tufts in the ground's
    // own color; the sparse, subtle look comes from that.
    poly(
      ctx,
      GRASS[(r * 97) | 0],
      gx - s * 0.6,
      gy,
      gx - s * 0.7,
      gy - s * 0.8,
      gx - s * 0.15,
      gy - s * 0.3,
      gx + s * 0.1,
      gy - s * 1.2,
      gx + s * 0.2,
      gy - s * 0.3,
      gx + s * 0.8,
      gy - s * 0.7,
      gx + s * 0.6,
      gy,
    );
  }
}

export function drawPalm(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  px: number,
  by: number,
  size: number,
  side: number,
): void {
  const h = size * 1.35;
  const w = h * 0.88;
  ctx.fillStyle = '#0f2a1455';
  ctx.beginPath();
  ctx.ellipse(px, by, w * 0.2, h * 0.025, 0, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.translate(px, by);
  ctx.scale(side, 1);
  ctx.drawImage(sprite, -w * 0.455, -h * 0.98, w, h);
  ctx.restore();
}
