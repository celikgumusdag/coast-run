import { CONFIG, PLAYER_Z } from '../config/game';
import { type Handling, handling, REFERENCE_KMH, type Stats } from '../config/stats';
import type { InputState } from '../input/InputState';
import type { Track } from './Track';

/** How far off the asphalt a car can get. */
const ROADSIDE = 1.45;
/** Where the asphalt ends, with a little margin for the kerb. */
const ASPHALT = 1.05;
/** How quickly the car takes up a new direction; it slides on a little, as a heavy thing does. */
const RESPONSE = 11;
/** A drift needs a real bend, speed, and the wheel held into the bend for a moment... */
const DRIFT_CURVE = 1.4;
const DRIFT_SPEED = 0.5;
const DRIFT_HOLD = 0.22;
/** ...and goes on this long after the wheel is let go, so that small corrections don't end it. */
const DRIFT_LINGER = 0.3;
/** How far the tail swings out, in radians. */
const DRIFT_ANGLE = 0.42;
/** How fast a drifting car still moves to the inside, in road half-widths a second. */
const DRIFT_INWARD = 0.3;
/** A drifting car covers the road this many times as fast, so that it gets clear of the traffic. */
const DRIFT_RUSH = 1.5;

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
  /** Speed sideways, in road half-widths a second. */
  sway = 0;
  /** How far the tail is out, in radians; positive in a bend to the right. */
  slip = 0;
  /** Seconds of the drift that is going on. */
  drift = 0;
  /** From 1 up to `DRIFT_RUSH` in a drift; grip and bends still go by `speed`. */
  private rush = 1;
  private held = 0;
  private linger = 0;
  private finished = 0;
  shake = 0;
  /** What is left in the nitrous bottle, from 0 to 1. */
  nos = 1;
  burning = false;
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
    this.sway = 0;
    this.slip = 0;
    this.finished = 0;
    this.stopDrift();
    this.shake = 0;
    this.nos = 1;
    this.burning = false;
  }

  /** Puts the car back between its limits, after steering or a bump. */
  keepWithinLimit(): void {
    if (Math.abs(this.x) <= ROADSIDE) return;
    this.x = Math.sign(this.x) * ROADSIDE;
    this.sway = 0;
  }

  get drifting(): boolean {
    return this.linger > 0;
  }

  /** The length in seconds of a drift that has just ended well; 0 if none has. */
  takeDrift(): number {
    const { finished } = this;
    this.finished = 0;
    return finished;
  }

  update(dt: number, input: InputState, track: Track): void {
    const offRoad = Math.abs(this.x) > ASPHALT;
    // Nitrous needs grip: on the grass it goes out, or it would carry the car past everything.
    this.burnNos(dt, Boolean(input.keys.nos) && !offRoad);
    const { topSpeed, acceleration, steering } = this.handling;
    const turning = Boolean(input.keys.left || input.keys.right);
    const gas = Boolean(input.keys.up) || input.touch;
    const steer = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0);
    const ratio = this.speed / CONFIG.MAX_SPEED;

    const limit = CONFIG.MAX_SPEED * topSpeed * (this.burning ? CONFIG.NOS_BOOST : 1);
    // While a steering key is held the car keeps its speed; only nitrous changes it.
    let accel = gas ? 4200 * acceleration * (1.15 - this.speed / limit) : -2500;
    if (turning) accel = 0;
    if (this.burning) accel = 9000;
    // The extra speed of the nitrous runs out gradually.
    if (this.speed > limit) accel = -3500;

    const before = this.speed;
    this.speed += accel * dt;
    if (before <= limit) this.speed = Math.min(this.speed, limit);

    const targetTilt = steer * Math.min(1, ratio * 1.4 + 0.25);
    this.steerTilt += (targetTilt - this.steerTilt) * Math.min(1, dt * 12);

    const segIndex = ((this.pos + PLAYER_Z) / CONFIG.SEG) | 0;
    const curve = track.curveAt(segIndex);
    // The bend pushes the car to the outside.
    const push = curve * ratio * ratio * (0.38 / steering);
    let turn = 2.2 * steering * Math.min(1, ratio * 2);
    // A sliding car follows the bend, so that a drift can be held all the way through.
    if (this.drifting && steer * curve > 0) turn = Math.min(turn, Math.abs(push) + DRIFT_INWARD);
    const wanted = steer * turn;
    this.sway += (wanted - this.sway) * (1 - Math.exp(-dt * RESPONSE));
    this.x += this.sway * dt;
    this.slide(dt, steer, ratio > DRIFT_SPEED ? curve : 0);
    this.x -= push * dt;

    // Off the asphalt: slow down and rattle.
    if (offRoad && this.speed > CONFIG.MAX_SPEED * 0.3) {
      // The faster the car, the harder the grass brakes.
      this.speed -= 9000 * Math.max(1, ratio * ratio) * dt;
      this.shake = Math.max(this.shake, 3);
    }

    this.keepWithinLimit();
    this.speed = Math.max(0, this.speed);
    this.rush += ((this.drifting ? DRIFT_RUSH : 1) - this.rush) * (1 - Math.exp(-dt * 6));
    this.pos += this.speed * this.rush * dt;
    this.shake *= 0.88;
  }

  /** Holding the wheel into a fast bend brings the tail out. */
  private slide(dt: number, steer: number, curve: number): void {
    const into = steer * curve > DRIFT_CURVE && Math.abs(this.x) <= ASPHALT;
    this.held = into ? this.held + dt : 0;
    this.linger = Math.max(0, this.linger - dt);
    if (into && (this.held >= DRIFT_HOLD || this.drifting)) {
      this.linger = DRIFT_LINGER;
      this.drift += dt * this.rush;
    }
    if (!this.drifting && this.drift > 0) {
      this.finished = this.drift;
      this.drift = 0;
    }
    const angle = this.drifting ? Math.sign(curve || this.slip) * DRIFT_ANGLE : 0;
    this.slip += (angle - this.slip) * (1 - Math.exp(-dt * 5));
  }

  /** Without a reward: after a crash. */
  private stopDrift(): void {
    this.held = 0;
    this.linger = 0;
    this.drift = 0;
    this.rush = 1;
  }

  /** Loses speed in a crash; a stronger car loses less, and burning nitrous goes straight through. */
  crash(): void {
    if (!this.burning) this.speed *= this.handling.crashSpeed;
    this.shake = 14;
    this.stopDrift();
  }

  private burnNos(dt: number, pressed: boolean): void {
    this.burning = pressed && this.nos > 0 && (this.burning || this.nos >= CONFIG.NOS_MIN);
    const fill = (this.drifting ? CONFIG.DRIFT_REFILL : 1) / CONFIG.NOS_REFILL;
    this.nos += dt * (this.burning ? -1 / this.handling.nosSeconds : fill);
    this.nos = Math.max(0, Math.min(1, this.nos));
  }

  get distanceKm(): number {
    return this.pos / CONFIG.METERS_PER_UNIT / 1000;
  }

  get speedKmh(): number {
    return Math.round(((this.speed * this.rush) / CONFIG.MAX_SPEED) * REFERENCE_KMH);
  }
}
