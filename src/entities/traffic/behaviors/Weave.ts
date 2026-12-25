import { pick, type Random } from '../../../utils/random';
import { LANE_GAP, LANES } from '../lanes';
import type { TrafficCar } from '../TrafficCar';
import type { DrivingBehavior } from './DrivingBehavior';

/** Wanders to a neighbouring lane every few seconds. */
export class Weave implements DrivingBehavior {
  readonly laneSpeed = 0.7;

  constructor(
    private wait: number,
    private readonly random: Random,
  ) {}

  steer(car: TrafficCar, dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 1 + this.random() * 2.5;
    car.targetX = pick(
      LANES.filter((lane) => Math.abs(lane - car.targetX) === LANE_GAP),
      this.random,
    );
  }
}
