import { CONFIG } from '../../config/game';
import { COMBO_SECONDS, dollars } from '../../config/money';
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

/** What the last coins were worth, with sparks flying off; `life` runs from 1 to 0. */
export function drawCash(
  ctx: CanvasRenderingContext2D,
  amount: number,
  life: number,
  { width: W, height: H, scale }: Viewport,
  calmMotion: boolean,
): void {
  const [x, y] = [W / 2, H * 0.47 - (calmMotion ? 0 : (1 - life) * 50 * scale)];
  ctx.save();
  ctx.globalAlpha = Math.min(1, life * 2);
  if (!calmMotion) {
    ctx.fillStyle = '#ffe98a';
    for (let i = 0; i < 10; i++) {
      const angle = i * 0.628;
      const reach = (30 + (1 - life) * 90) * scale;
      const size = (2 + life * 4) * scale;
      ctx.fillRect(x + Math.cos(angle) * reach * 1.5, y - 14 + Math.sin(angle) * reach, size, size);
    }
  }
  outlinedText(ctx, `+${dollars(amount)}`, x, y, 46 * scale, '#ffd23f', '#5a3200');
  ctx.restore();
}

/** "Drift! +$10": how the money was made; `life` runs down to 0. */
export function drawFeat(
  ctx: CanvasRenderingContext2D,
  text: string,
  life: number,
  { width: W, height: H, scale }: Viewport,
  calmMotion: boolean,
): void {
  ctx.save();
  ctx.globalAlpha = Math.min(1, life * 2);
  const y = H * 0.54 - (calmMotion ? 0 : (1 - Math.min(1, life)) * 40);
  outlinedText(ctx, text, W / 2, y, 30 * scale, '#ffd23f', '#17172b');
  ctx.restore();
}

/** The length of the combo at the side, with a bar for the time left to go on with it. */
export function drawCombo(
  ctx: CanvasRenderingContext2D,
  { count, left }: { count: number; left: number },
  { width: W, height: H, scale }: Viewport,
): void {
  const [wide, x, y] = [92 * scale, W - 62 * scale, H * 0.34];
  ctx.save();
  outlinedText(ctx, 'Combo', x, y - 34 * scale, 20 * scale, '#fff6e9', '#17172b');
  outlinedText(ctx, `x${count}`, x, y, 38 * scale, '#ff9d3c', '#17172b');
  box(ctx, '#17172bb0', x - wide / 2, y + 10 * scale, wide, 7 * scale);
  box(ctx, '#ffd23f', x - wide / 2, y + 10 * scale, (wide * left) / COMBO_SECONDS, 7 * scale);
  ctx.restore();
}

export function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  { width, height, scale }: Viewport,
): void {
  ctx.fillStyle = '#ffd23f';
  ctx.textAlign = 'center';
  ctx.font = `${34 * scale}px ${DISPLAY_FONT}`;
  ctx.fillText(`Checkpoint! +${CONFIG.CHECKPOINT_BONUS} s`, width / 2, height * 0.3);
}

export function drawPauseHint(ctx: CanvasRenderingContext2D, { width, height }: Viewport): void {
  ctx.fillStyle = '#fff6e9';
  ctx.textAlign = 'center';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Paused. Press P or tap to resume.', width / 2, height * 0.4, width - 24);
}
