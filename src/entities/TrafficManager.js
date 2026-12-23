import { CONFIG, PLAYER_Z } from '../core/Config.js';

const LANES = [-0.65, 0, 0.65];

export class TrafficManager {
  constructor() {
    this.cars = [];
    this.reset();
  }

  reset() {
    this.cars = Array.from({ length: CONFIG.TRAFFIC_COUNT }, (_, i) =>
      this.createCar(5000 + i * 3600, i)
    );
  }

  createCar(z, index) {
    return {
      z,
      x: LANES[(Math.random() * LANES.length) | 0],
      v: CONFIG.MAX_SPEED * (0.25 + Math.random() * 0.3),
      c: CONFIG.TRAFFIC_COLORS[index % CONFIG.TRAFFIC_COLORS.length],
    };
  }

  update(dt, player) {
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      c.z += c.v * dt;
      const rel = c.z - player.pos - PLAYER_Z;

      if (Math.abs(rel) < 220 && Math.abs(c.x - player.x) < 0.4 && player.speed > c.v) {
        player.speed = c.v * 0.5;
        player.x += player.x < c.x ? -0.18 : 0.18;
        player.shake = 14;
        c.z += 300;
      }

      if (c.z < player.pos || rel > 40000) {
        this.cars[i] = this.createCar(
          player.pos + CONFIG.DRAW * CONFIG.SEG * (0.8 + Math.random() * 0.5),
          i
        );
      }
    }
  }
}
