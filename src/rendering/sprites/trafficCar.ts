import { box, poly, shade } from '../canvas';

/** Rear view of another driver's car, `w` wide with its wheels at (cx, by). */
export function drawTrafficCar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  w: number,
  color: string,
): void {
  const h = w * 0.62;

  ctx.save();
  ctx.translate(cx, by);

  box(ctx, '#0005', -w * 0.6, -h * 0.06, w * 1.2, h * 0.16);
  for (const sx of [-0.54, 0.34]) {
    box(ctx, '#141522', w * sx, -h * 0.34, w * 0.2, h * 0.34);
    box(ctx, '#383b54', w * (sx + 0.04), -h * 0.26, w * 0.12, h * 0.16);
  }

  box(ctx, '#10111c', -w * 0.38, -h * 0.22, w * 0.76, h * 0.14);
  box(ctx, shade(color, -26), -w * 0.54, -h * 0.54, w * 1.08, h * 0.28);
  box(ctx, color, -w * 0.5, -h * 0.72, w, h * 0.36);
  box(ctx, '#fff6e9cc', -w * 0.14, -h * 0.72, w * 0.08, h * 0.36);
  box(ctx, '#fff6e9cc', w * 0.06, -h * 0.72, w * 0.08, h * 0.36);

  poly(
    ctx,
    shade(color, 18),
    -w * 0.36,
    -h * 0.72,
    -w * 0.25,
    -h * 1.06,
    w * 0.25,
    -h * 1.06,
    w * 0.36,
    -h * 0.72,
  );
  poly(
    ctx,
    '#1c2548',
    -w * 0.3,
    -h * 0.75,
    -w * 0.21,
    -h * 0.99,
    w * 0.21,
    -h * 0.99,
    w * 0.3,
    -h * 0.75,
  );
  poly(
    ctx,
    '#fff6e955',
    -w * 0.16,
    -h * 0.98,
    -w * 0.11,
    -h * 0.98,
    -w * 0.18,
    -h * 0.76,
    -w * 0.25,
    -h * 0.76,
  );

  box(ctx, '#9b1c31', -w * 0.46, -h * 0.58, w * 0.24, h * 0.15);
  box(ctx, '#9b1c31', w * 0.22, -h * 0.58, w * 0.24, h * 0.15);

  ctx.restore();
}
