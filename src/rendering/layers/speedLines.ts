import type { Viewport } from '../Scene';

const LINES = 34;

/** White streaks along the edges of the picture. `strength` runs from 0 to 1. */
export function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  strength: number,
  time: number,
  { width: W, height: H, scale }: Viewport,
): void {
  const [cx, cy] = [W / 2, H * 0.42];
  const far = Math.hypot(W, H) * 0.62;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < LINES; i++) {
    const angle = i * 2.399;
    const travel = (time * (1.6 + (i % 5) * 0.25) + i * 0.37) % 1;
    const from = far * (0.55 + travel * 0.45);
    const to = from + far * 0.13 * (0.5 + travel);
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    ctx.globalAlpha = strength * travel * 0.5;
    ctx.strokeStyle = i % 4 ? '#fff6e9' : '#8ff5ff';
    ctx.lineWidth = (1 + travel * 2) * scale;
    ctx.beginPath();
    ctx.moveTo(cx + x * from, cy + y * from);
    ctx.lineTo(cx + x * to, cy + y * to);
    ctx.stroke();
  }
  ctx.restore();
}
