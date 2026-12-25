import type { DrivingBehavior } from './DrivingBehavior';

/** Stays in its lane. */
export class Cruise implements DrivingBehavior {
  readonly laneSpeed = 1.5;

  steer(): void {}
}
