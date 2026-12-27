/** Small drawing helpers shared by everything that paints on a canvas. */
export type Paint = string | CanvasGradient;

export function box(
  ctx: CanvasRenderingContext2D,
  color: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
