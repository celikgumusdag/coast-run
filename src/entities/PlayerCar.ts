import { CONFIG, PLAYER_Z } from '../config/game';
import { type Handling, handling, REFERENCE_KMH, type Stats } from '../config/stats';
import type { InputState } from '../input/InputState';
import type { Track } from './Track';

/** How far off the asphalt a car can get in a normal race. */
const ROADSIDE = 1.45;

export interface CarSpec {
  readonly id: string;
  readonly name: string;
  /** Color other drivers avoid; also the mini-map dot. */
  readonly traffic: string;
  readonly stats: Stats;
}

/** The player's physics. */
export class PlayerCar<C extends CarSpec = CarSpec> {
  pos = 0;
  /** Sideways position in road half-widths; 0 is the middle. */
  x = 0;
  speed = 0;
  steerTilt = 0;
  shake = 0;
  /** How far from the middle of the road the car can go. */
  limit = ROADSIDE;
  /** Steering also gives gas, instead of holding the speed. */
  gasWhileSteering = false;
  /** What is left in the nitrous bottle, from 0 to 1. */
  nos = 1;
  burning = false;
  /** Off in Toddler Mode. */
  hasNos = true;
  private handling: Handling;

  constructor(private spec: C) {
    this.handling = handling(spec.stats);
  }

  get car(): C {
    return this.spec;
  }

  set car(car: C) {
    this.spec = car;
    this.handling = handling(car.stats);
  }

  reset(): void {
    this.pos = 0;
    this.x = 0;
    this.speed = 0;
    this.steerTilt = 0;
    this.shake = 0;
    this.limit = ROADSIDE;
    this.gasWhileSteering = false;
    this.nos = 1;
    this.burning = false;
    this.hasNos = true;
  }

  /** Puts the car back between its limits, after steering or a bump. */
  keepWithinLimit(): void {
    this.x = Math.max(-this.limit, Math.min(this.limit, this.x));
  }

  update(dt: number, input: InputState, track: Track): void {
    this.burnNos(dt, Boolean(input.keys.nos));
    const { topSpeed, acceleration, steering } = this.handling;
    const turning = Boolean(input.keys.left || input.keys.right);
    const gas = Boolean(input.keys.up) || input.touch || (this.gasWhileSteering && turning);
    const steer = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0);
    const ratio = this.speed / CONFIG.MAX_SPEED;

    const limit = CONFIG.MAX_SPEED * topSpeed * (this.burning ? CONFIG.NOS_BOOST : 1);
    // While a steering key is held the car keeps its speed; only nitrous changes it.
    const holding = turning && !this.gasWhileSteering;
    let accel = gas ? 4200 * acceleration * (1.15 - this.speed / limit) : -2500;
    if (holding) accel = 0;
    if (this.burning) accel = 9000;
    // The extra speed of the nitrous runs out gradually.
    if (this.speed > limit) accel = -3500;

    const before = this.speed;
    this.speed += accel * dt;
    if (before <= limit) this.speed = Math.min(this.speed, limit);

    const targetTilt = steer * Math.min(1, ratio * 1.4 + 0.25);
    this.steerTilt += (targetTilt - this.steerTilt) * Math.min(1, dt * 12);

    this.x += steer * 2.2 * steering * dt * Math.min(1, ratio * 2);
    const segIndex = ((this.pos + PLAYER_Z) / CONFIG.SEG) | 0;
    this.x -= track.curveAt(segIndex) * ratio * ratio * (0.38 / steering) * dt;

    // Off the asphalt: slow down and rattle.
    if (Math.abs(this.x) > 1.05 && this.speed > CONFIG.MAX_SPEED * 0.3) {
      this.speed -= 9000 * dt;
      this.shake = Math.max(this.shake, 3);
    }

    this.keepWithinLimit();
    this.speed = Math.max(0, this.speed);
    this.pos += this.speed * dt;
    this.shake *= 0.88;
  }

  /** Loses speed in a crash; a stronger car loses less. */
  crash(): void {
    this.speed *= this.handling.crashSpeed;
    this.shake = 14;
    this.burning = false;
  }

  private burnNos(dt: number, pressed: boolean): void {
    this.burning =
      this.hasNos && pressed && this.nos > 0 && (this.burning || this.nos >= CONFIG.NOS_MIN);
    this.nos += this.burning ? -dt / this.handling.nosSeconds : dt / CONFIG.NOS_REFILL;
    this.nos = Math.max(0, Math.min(1, this.nos));
  }

  get distanceKm(): number {
    return this.pos / CONFIG.METERS_PER_UNIT / 1000;
  }

  get speedKmh(): number {
    return Math.round((this.speed / CONFIG.MAX_SPEED) * REFERENCE_KMH);
  }
}
