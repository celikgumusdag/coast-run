import { box, ellipse } from '../canvas';
import type { Viewport } from '../Scene';

/** Dusk sky, setting sun and the sea below the horizon. */
export function drawSky(ctx: CanvasRenderingContext2D, { width: W, height: H }: Viewport): void {
  const horizon = H / 2;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#232558');
  sky.addColorStop(0.6, '#8a4f8f');
  sky.addColorStop(1, '#ff9b71');
  box(ctx, sky, 0, 0, W, horizon);

  const sun = Math.min(W, H) * 0.13;
  ellipse(ctx, '#ffd98a', W * 0.68, horizon, sun, sun, Math.PI, 0);

  box(ctx, '#1f6f8b', 0, horizon, W, H - horizon);
}
