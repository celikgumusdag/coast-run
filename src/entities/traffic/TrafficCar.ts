import type { DrivingBehavior, Surroundings } from './behaviors/DrivingBehavior';
import { farthestLane } from './lanes';

/** Set once the player has hit the car; it then tumbles off the road. */
export interface Crash {
  time: number;
  readonly duration: number;
  readonly direction: 1 | -1;
}

export class TrafficCar {
  targetX: number;
  crash: Crash | null = null;
  /** The player has drawn level with it once. */
  levelled = false;

  constructor(
    public z: number,
    public x: number,
    readonly speed: number,
    readonly color: string,
    private readonly behavior: DrivingBehavior,
  ) {
    this.targetX = x;
  }

  /** Heads for the lane furthest from the player. */
  pullOut(dt: number, playerX: number): void {
    this.targetX = farthestLane(playerX);
    this.moveTowardsTarget(1.5 * dt);
  }

  steer(dt: number, surroundings: Surroundings): void {
    this.behavior.steer(this, dt, surroundings);
    this.moveTowardsTarget(this.behavior.laneSpeed * dt);
  }

  private moveTowardsTarget(step: number): void {
    this.x += Math.max(-step, Math.min(step, this.targetX - this.x));
  }
}
