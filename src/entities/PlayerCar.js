import { CONFIG, PLAYER_Z } from '../core/Config.js';

export class PlayerCar {
  constructor(paint = '#ffd23f') {
    this.paint = paint;
    this.reset();
  }

  reset() {
    this.pos = 0;
    this.x = 0;
    this.speed = 0;
    this.steerTilt = 0;
    this.shake = 0;
  }

  update(dt, input, track) {
    const gas = Boolean(input.keys.up) || (input.touch && !input.keys.down);
    const steer = (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0);
    const ratio = this.speed / CONFIG.MAX_SPEED;

    const accel = input.keys.down
      ? -11000
      : gas
        ? 4200 * (1.15 - ratio)
        : -2500;

    this.speed += (accel - (steer ? 500 : 0)) * dt;

    const targetTilt = steer * Math.min(1, ratio * 1.4 + 0.25);
    this.steerTilt += (targetTilt - this.steerTilt) * Math.min(1, dt * 12);

    this.x += steer * 2.2 * dt * Math.min(1, ratio * 2);
    const segIndex = ((this.pos + PLAYER_Z) / CONFIG.SEG) | 0;
    this.x -= track.curveAt(segIndex) * ratio * ratio * 0.38 * dt;

    if (Math.abs(this.x) > 1.05 && this.speed > CONFIG.MAX_SPEED * 0.3) {
      this.speed -= 9000 * dt;
      this.shake = Math.max(this.shake, 3);
    }

    this.x = Math.max(-1.8, Math.min(1.8, this.x));
    this.speed = Math.max(0, Math.min(CONFIG.MAX_SPEED, this.speed));
    this.pos += this.speed * dt;
    this.shake *= 0.88;
  }

  get distanceKm() {
    return this.pos / CONFIG.METERS_PER_UNIT / 1000;
  }

  get speedKmh() {
    return Math.round((this.speed / CONFIG.MAX_SPEED) * 280);
  }
}
