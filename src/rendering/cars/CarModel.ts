import type { CarSpec } from '../../entities/PlayerCar';

export interface CarModel extends CarSpec {
  /**
   * Paints the rear view, about 232 units wide with the road at y = 0.
   * `lamp` is the tail-lamp color, brighter while braking.
   */
  draw(g: CanvasRenderingContext2D, lamp: string): void;
}
