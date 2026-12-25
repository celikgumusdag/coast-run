import { nearestLane } from '../lanes';
import type { TrafficCar } from '../TrafficCar';
import type { DrivingBehavior, Surroundings } from './DrivingBehavior';

/** Swerves once into the player's lane as the player closes in. */
export class CutIn implements DrivingBehavior {
  readonly laneSpeed = 1.5;
  private armed = true;

  /** @param range how close the player gets before the swerve */
  constructor(private readonly range: number) {}

  steer(car: TrafficCar, _dt: number, { gap, playerX, playerSpeed }: Surroundings): void {
    if (!this.armed || gap <= 0 || gap >= this.range || playerSpeed <= car.speed) return;
    this.armed = false;
    car.targetX = nearestLane(playerX);
  }
}
