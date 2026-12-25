import { box, poly } from '../canvas';

export interface MarkerSpot {
  x: number;
  y: number;
  r: number;
}

/** Hourglass medallion floating above the time pad. */
export function drawMarker(ctx: CanvasRenderingContext2D, { x, y, r }: MarkerSpot): void {
  if (r < 2) return;
  ctx.save();
  ctx.translate(x, y - r * 1.5);

  ctx.shadowColor = '#35d0a0';
  ctx.shadowBlur = r * 0.6;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#35d0a0';
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  const w = r * 0.42;
  const h = r * 0.56;
  // Sand: what is left on top, and the pile below.
  poly(ctx, '#f5b301', -w * 0.55, -h * 0.45, w * 0.55, -h * 0.45, 0, -h * 0.04);
  poly(ctx, '#f5b301', -w * 0.8, h * 0.9, 0, h * 0.35, w * 0.8, h * 0.9);
  box(ctx, '#f5b301', -r * 0.025, -h * 0.05, r * 0.05, h * 0.6);

  // Glass and the two caps.
  ctx.strokeStyle = '#1f9d75';
  ctx.lineWidth = r * 0.08;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * w, -h);
    ctx.bezierCurveTo(side * w, -h * 0.4, side * w * 0.12, -h * 0.2, side * w * 0.12, 0);
    ctx.bezierCurveTo(side * w * 0.12, h * 0.2, side * w, h * 0.4, side * w, h);
  }
  ctx.stroke();
  ctx.lineWidth = r * 0.14;
  ctx.beginPath();
  for (const cap of [-h, h]) {
    ctx.moveTo(-w * 1.2, cap);
    ctx.lineTo(w * 1.2, cap);
  }
  ctx.stroke();
  ctx.restore();
}
