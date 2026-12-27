import type { Gearbox } from './profiles';

/** Revs at which the gearbox changes up, as a share of the red line. */
const CHANGE_UP = 0.96;
/** It changes down when the lower gear would stay below this. */
const CHANGE_DOWN = 0.62;
/** The clutch slips up to here when pulling away. */
const LAUNCH = 0.34;
/** Gaining the car's top speed in this many seconds counts as full throttle. */
const FULL_PULL = 9;

/** Turns the car's speed into revs, load and gear changes. */
export class Drivetrain {
  rpm: number;
  /** Throttle: 0 is lifted, 1 is flat out. */
  load = 0;
  gear = 0;
  private shifting = 0;
  private last = 0;
  private pull = 0;

  constructor(private readonly box: Gearbox) {
    this.rpm = box.idle;
  }

  get changingGear(): boolean {
    return this.shifting > 0;
  }

  /** `speed` is a share of top speed. */
  update(dt: number, speed: number, gas: boolean): void {
    const { idle, redline, shift, response } = this.box;
    this.pull += ((speed - this.last) / dt - this.pull) * Math.min(1, dt * 8);
    this.last = speed;

    while (this.gear > 0 && this.revs(speed, this.gear - 1) < redline * CHANGE_DOWN) this.gear--;
    if (this.revs(speed) > redline * CHANGE_UP && this.gear < this.box.gears.length - 1) {
      this.gear++;
      this.shifting = shift;
    }
    this.shifting = Math.max(0, this.shifting - dt);

    const lowest = idle + (gas ? (redline * LAUNCH - idle) * Math.max(0, 1 - speed * 6) : 0);
    const target = Math.max(idle, lowest, Math.min(redline, this.revs(speed)));
    this.rpm += (target - this.rpm) * Math.min(1, dt * response * (this.changingGear ? 1.6 : 1));

    // Holding a speed takes about half the throttle; gaining speed takes the rest.
    const wanted = gas ? Math.min(1, 0.5 + this.pull * FULL_PULL * 0.5) : 0.06;
    const throttle = this.changingGear ? 0.04 : Math.max(0.06, wanted);
    this.load += (throttle - this.load) * Math.min(1, dt * 22);
  }

  private revs(speed: number, gear = this.gear): number {
    return (speed / (this.box.gears[gear] ?? 1)) * this.box.redline;
  }
}
