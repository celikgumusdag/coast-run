import { CONFIG } from '../../config/game';
import type { TrafficCar } from '../../entities/traffic/TrafficCar';
import type { Point, Viewport } from '../Scene';
import { drawTrafficCar } from '../sprites/trafficCar';

/** The cars standing on one road segment, including any tumbling away after a crash. */
export function drawSegmentTraffic(
  ctx: CanvasRenderingContext2D,
  cars: readonly TrafficCar[],
  a: Point,
  b: Point,
  segment: number,
  { height, projectionWidth }: Viewport,
  calmMotion: boolean,
): void {
  for (const car of cars) {
    if (((car.z / CONFIG.SEG) | 0) !== segment) continue;
    const t = (car.z % CONFIG.SEG) / CONFIG.SEG;
    const mix = (k: keyof Point) => a[k] + (b[k] - a[k]) * t;
    const x = mix('x') + mix('w') * car.x;
    const y = mix('y');
    const width = mix('w') * 0.42;

    if (!car.crash) {
      drawTrafficCar(ctx, x, y, width, car.color);
      continue;
    }
    const { time, duration, direction } = car.crash;
    const progress = Math.min(1, time / duration);
    const scale = 1 - progress * 0.55;
    ctx.save();
    ctx.globalAlpha *= 1 - progress;
    ctx.translate(
      x + direction * projectionWidth * progress * 0.3,
      y - height * progress * progress,
    );
    if (!calmMotion) ctx.rotate(direction * progress * Math.PI * 3);
    ctx.scale(scale, scale);
    drawTrafficCar(ctx, 0, 0, width, car.color);
    ctx.restore();
  }
}
