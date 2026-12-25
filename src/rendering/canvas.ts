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

/** Fills the polygon through the given x, y pairs; without a color the last fill is reused. */
export function poly(
  ctx: CanvasRenderingContext2D,
  color: Paint | undefined,
  ...points: number[]
): void {
  if (color !== undefined) ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i] as number;
    const y = points[i + 1] as number;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.fill();
}

export function ellipse(
  ctx: CanvasRenderingContext2D,
  color: Paint,
  x: number,
  y: number,
  rx: number,
  ry: number,
  from = 0,
  to = Math.PI * 2,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, from, to);
  ctx.fill();
}

/** Lightens (positive amount) or darkens a `#rrggbb` color. */
export function shade(hex: string, amount: number): string {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

/** Repeatable noise in [0, 1) for scenery that must not flicker. */
export function hash(n: number): number {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}
