import { CONFIG } from '../../config/game';
import { box } from '../canvas';
import type { Viewport } from '../Scene';

const DISPLAY_FONT = "'Racing Sans One', Impact, sans-serif";

function outlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  stroke: string,
): void {
  ctx.textAlign = 'center';
  ctx.font = `${size}px ${DISPLAY_FONT}`;
  ctx.lineWidth = 6;
  ctx.strokeStyle = stroke;
  ctx.fillStyle = fill;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

/** Red flash and a rising "-1 s" after a crash; `life` runs from 1 to 0. */
export function drawPenalty(
  ctx: CanvasRenderingContext2D,
  life: number,
  { width: W, height: H, scale }: Viewport,
  calmMotion: boolean,
): void {
  ctx.save();
  if (!calmMotion) {
    ctx.globalAlpha = Math.max(0, life - 0.6) * 0.9;
    box(ctx, '#ff2a2a', 0, 0, W, H);
  }
  ctx.globalAlpha = Math.min(1, life * 2);
  const y = H * 0.45 - (calmMotion ? 0 : (1 - life) * 60);
  outlinedText(ctx, `-${CONFIG.CRASH_PENALTY} s`, W / 2, y, 64 * scale, '#e3132c', '#fff6e9');
  ctx.restore();
}

/** A rising "+10 s" after picking up a marker; `life` runs from 1 to 0. */
export function drawMarkerBonus(
  ctx: CanvasRenderingContext2D,
  life: number,
  { width: W, height: H, scale }: Viewport,
  calmMotion: boolean,
): void {
  ctx.save();
  ctx.globalAlpha = Math.min(1, life * 2);
  const y = H * 0.38 - (calmMotion ? 0 : (1 - life) * 60);
  outlinedText(ctx, `+${CONFIG.MARKER_BONUS} s`, W / 2, y, 54 * scale, '#35d0a0', '#17172b');
  ctx.restore();
}

export function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  toddler: boolean,
  { width, height, scale }: Viewport,
): void {
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'center';
  ctx.font = `${34 * scale}px ${DISPLAY_FONT}`;
  ctx.fillText(
    toddler ? 'Checkpoint!' : `Checkpoint! +${CONFIG.CHECKPOINT_BONUS} s`,
    width / 2,
    height * 0.3,
  );
}

export function drawPauseHint(ctx: CanvasRenderingContext2D, { width, height }: Viewport): void {
  ctx.fillStyle = '#fff6e9';
  ctx.textAlign = 'center';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Paused. Press P or tap to resume.', width / 2, height * 0.4, width - 24);
}
