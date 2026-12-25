import type { DrivingBehavior, Surroundings } from './behaviors/DrivingBehavior';

/** Set once the player has hit the car; it then tumbles off the road. */
export interface Crash {
  time: number;
  readonly duration: number;
  readonly direction: 1 | -1;
}

export class TrafficCar {
  targetX: number;
  crash: Crash | null = null;

  constructor(
    public z: number,
    public x: number,
    readonly speed: number,
    readonly color: string,
    private readonly behavior: DrivingBehavior,
  ) {
    this.targetX = x;
  }

  steer(dt: number, surroundings: Surroundings): void {
    this.behavior.steer(this, dt, surroundings);
    const step = this.behavior.laneSpeed * dt;
    this.x += Math.max(-step, Math.min(step, this.targetX - this.x));
  }
}
