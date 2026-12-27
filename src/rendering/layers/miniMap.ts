import { CHECKPOINT_DIST, CONFIG, FINISH_DIST, PLAYER_Z } from '../../config/game';
import type { PlayerCar } from '../../entities/PlayerCar';
import { box } from '../canvas';
import type { Viewport } from '../Scene';

/** Vertical progress strip: checkpoints, finish and the distance to the next one. */
export function drawMiniMap(
  ctx: CanvasRenderingContext2D,
  player: PlayerCar,
  nextCheckpoint: number,
  view: Viewport,
): void {
  const height = view.height / view.scale;
  const h = Math.min(240, height * 0.42);
  const top = Math.max(108, height * 0.19);
  const cx = 44;
  const at = player.pos + PLAYER_Z;
  const y = (d: number) => top + h - 8 - (h - 16) * Math.min(1, d / FINISH_DIST);

  ctx.save();
  ctx.scale(view.scale, view.scale);
  box(ctx, '#232558cc', 12, top - 24, 64, h + 64);
  box(ctx, '#fff6e955', cx - 3, y(FINISH_DIST), 6, y(0) - y(FINISH_DIST));
  box(ctx, '#fff6e9', cx - 3, y(at), 6, y(0) - y(at));

  for (let d = CHECKPOINT_DIST; d < FINISH_DIST; d += CHECKPOINT_DIST) {
    box(
      ctx,
      d === nextCheckpoint ? '#ffd23f' : d < nextCheckpoint ? '#47a06a' : '#fff6e9',
      cx - 13,
      y(d) - 3,
      26,
      d === nextCheckpoint ? 7 : 4,
    );
  }

  for (let k = 0; k < 12; k++) {
    box(
      ctx,
      ((k % 6) + ((k / 6) | 0)) % 2 ? '#17172b' : '#fff',
      cx - 15 + (k % 6) * 5,
      y(FINISH_DIST) - 5 + ((k / 6) | 0) * 5,
      5,
      5,
    );
  }

  ctx.fillStyle = player.car.traffic;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, y(at), 7, 0, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff6e9';
  ctx.textAlign = 'center';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Finish', cx, top - 10);
  ctx.fillText(nextCheckpoint < FINISH_DIST ? 'Next in' : 'Finish in', cx, top + h + 14);
  ctx.fillText(
    `${(Math.max(0, nextCheckpoint - at) / CONFIG.METERS_PER_UNIT / 1000).toFixed(2)} km`,
    cx,
    top + h + 30,
  );
  ctx.restore();
}
