import { box, ellipse } from '../canvas';
import type { CarModel } from './CarModel';

export interface CarPose {
  brake?: boolean;
  steerTilt?: number;
  speedRatio?: number;
}

/** Draws the player's car `w` wide, with shadow, lean, exhaust flames and brake glow. */
export function drawPlayerCar(
  g: CanvasRenderingContext2D,
  cx: number,
  by: number,
  w: number,
  car: CarModel,
  { brake = false, steerTilt = 0, speedRatio = 0 }: CarPose = {},
): void {
  g.save();
  g.translate(cx, by);
  g.rotate(steerTilt * 0.065);
  g.scale(w / 200, w / 200);

  box(g, '#0005', -120, -6, 240, 14);
  car.draw(g, brake ? '#ff2a2a' : '#c2213d');

  if (speedRatio > 0.35) {
    box(g, '#ff9f1c', -40, -26, 16, 9);
    box(g, '#ff9f1c', 24, -26, 16, 9);
  }
  if (brake) {
    g.globalAlpha = 0.35;
    ellipse(g, '#ff2a2a', -62, -76, 34, 18);
    ellipse(g, '#ff2a2a', 62, -76, 34, 18);
  }
  g.restore();
}
