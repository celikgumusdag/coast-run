import { CONFIG, PLAYER_Z } from '../config/game';
import type { InputState } from '../input/InputState';
import type { Track } from './Track';

/** How far off the asphalt a car can get in a normal race. */
const ROADSIDE = 1.45;

export interface CarSpec {
  readonly id: string;
  readonly name: string;
  /** Color other drivers avoid; also the mini-map dot. */
  readonly traffic: string;
}

/** The player's physics. All cars drive the same; `car` is looks and sound. */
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

  constructor(public car: C) {}

  reset(): void {
    this.pos = 0;
    this.x = 0;
    this.speed = 0;
    this.steerTilt = 0;
    this.shake = 0;
    this.limit = ROADSIDE;
    this.gasWhileSteering = false;
  }

  /** Puts the car back between its limits, after steering or a bump. */
  keepWithinLimit(): void {
    this.x = Math.max(-this.limit, Math.min(this.limit, this.x));
  }

  update(dt: number, input: InputState, track: Track): void {
    const turning = Boolean(input.keys.left || input.keys.right);
    const gas =
      Boolean(input.keys.up) ||
      (input.touch && !input.keys.down) ||
      (this.gasWhileSteering && turning);
    const steer = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0);
    const ratio = this.speed / CONFIG.MAX_SPEED;

    // While a steering key is held the car keeps its speed; only the brake changes it.
    const holding = turning && !this.gasWhileSteering;
    const accel = input.keys.down ? -11000 : holding ? 0 : gas ? 4200 * (1.15 - ratio) : -2500;

    this.speed += accel * dt;

    const targetTilt = steer * Math.min(1, ratio * 1.4 + 0.25);
    this.steerTilt += (targetTilt - this.steerTilt) * Math.min(1, dt * 12);

    this.x += steer * 2.2 * dt * Math.min(1, ratio * 2);
    const segIndex = ((this.pos + PLAYER_Z) / CONFIG.SEG) | 0;
    this.x -= track.curveAt(segIndex) * ratio * ratio * 0.38 * dt;

    // Off the asphalt: slow down and rattle.
    if (Math.abs(this.x) > 1.05 && this.speed > CONFIG.MAX_SPEED * 0.3) {
      this.speed -= 9000 * dt;
      this.shake = Math.max(this.shake, 3);
    }

    this.keepWithinLimit();
    this.speed = Math.max(0, Math.min(CONFIG.MAX_SPEED, this.speed));
    this.pos += this.speed * dt;
    this.shake *= 0.88;
  }

  get distanceKm(): number {
    return this.pos / CONFIG.METERS_PER_UNIT / 1000;
  }

  get speedKmh(): number {
    return Math.round((this.speed / CONFIG.MAX_SPEED) * 280);
  }
}
