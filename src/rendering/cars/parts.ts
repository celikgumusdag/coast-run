import { box } from '../canvas';

/** Outline color of tyres and trim. */
export const DK = '#141522';
/** Glass. */
export const GL = '#1c2548';

export function wheels(g: CanvasRenderingContext2D, x: number, w: number, h: number): void {
  for (const s of [-1, 1]) {
    const left = s < 0 ? -x - w : x;
    box(g, DK, left, -h, w, h);
    box(g, '#383b54', left + w * 0.2, -h * 0.75, w * 0.6, h * 0.5);
  }
}

export function lamps(
  g: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  box(g, color, -x - w, y, w, h);
  box(g, color, x, y, w, h);
}
