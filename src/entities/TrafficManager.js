import { CONFIG, PLAYER_Z } from '../core/Config.js';

const LANES = [-0.65, 0, 0.65];

export class TrafficManager {
  constructor() {
    this.cars = [];
    this.count = CONFIG.TRAFFIC_COUNT;
    this.reset();
  }

  reset() {
    // More cars share the same stretch of road, so they start closer together.
    const gap = 32400 / this.count;
    this.cars = Array.from({ length: this.count }, (_, i) =>
      this.createCar(5000 + i * gap, i)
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

  // Returns true if the player hit a car during this step.
  update(dt, player) {
    let hit = false;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      c.z += c.v * dt;
      const rel = c.z - player.pos - PLAYER_Z;

      if (c.crash) {
        c.crash.time += dt;
        if (c.crash.time >= c.crash.duration) {
          this.cars[i] = this.createCar(
            player.pos + CONFIG.DRAW * CONFIG.SEG * (0.8 + Math.random() * 0.5),
            i
          );
        }
        continue;
      }

      if (Math.abs(rel) < 220 && Math.abs(c.x - player.x) < 0.4 && player.speed > c.v) {
        const direction = c.x >= player.x ? 1 : -1;
        player.speed = c.v * 0.5;
        player.x += player.x < c.x ? -0.18 : 0.18;
        player.shake = 14;
        hit = true;
        c.crash = {
          time: 0,
          duration: 1.2,
          direction,
        };
      }

      if (c.z < player.pos || rel > 40000) {
        this.cars[i] = this.createCar(
          player.pos + CONFIG.DRAW * CONFIG.SEG * (0.8 + Math.random() * 0.5),
          i
        );
      }
    }
    return hit;
  }
}
