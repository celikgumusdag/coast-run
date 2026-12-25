import { CONFIG, PAINTS, PLAYER_Z } from '../core/Config.js';

const LANES = [-0.65, 0, 0.65];
const WEAVE_SPEED = 0.7; // road half-widths per second
const CUT_SPEED = 1.5;

const nearestLane = (x) => LANES.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));

export class TrafficManager {
  constructor() {
    this.cars = [];
    this.level = CONFIG.LEVELS.easy;
    this.playerPaint = '';
    this.reset();
  }

  reset() {
    // More cars share the same stretch of road, so they start closer together.
    const gap = 32400 / this.level.cars;
    this.cars = Array.from({ length: this.level.cars }, (_, i) =>
      this.createCar(5000 + i * gap, i)
    );
  }

  // Changes difficulty mid-race; extra cars join out of sight.
  setLevel(level, player) {
    this.level = level;
    while (this.cars.length < level.cars) {
      const z = player.pos + CONFIG.DRAW * CONFIG.SEG * (1 + Math.random() * 1.5);
      this.cars.push(this.createCar(z, this.cars.length));
    }
  }

  createCar(z, index) {
    const x = LANES[(Math.random() * LANES.length) | 0];
    const roll = Math.random();
    const { weave, cut } = this.level;
    const colors = PAINTS.map(([hex]) => hex).filter((hex) => hex !== this.playerPaint);
    return {
      z,
      x,
      targetX: x,
      cutter: roll < cut,
      weaver: roll >= cut && roll < cut + weave,
      wait: 0.5 + Math.random() * 2,
      // How close the player gets before a cutter swerves.
      cutAt: 3500 + Math.random() * 3000,
      v: CONFIG.MAX_SPEED * (0.25 + Math.random() * 0.3),
      c: colors[index % colors.length],
    };
  }

  // Lane changes: weavers wander, cutters swerve once into the player's lane.
  steer(c, dt, rel, player) {
    if (c.weaver && (c.wait -= dt) <= 0) {
      c.wait = 1 + Math.random() * 2.5;
      const options = LANES.filter((lane) => Math.abs(lane - c.targetX) === 0.65);
      c.targetX = options[(Math.random() * options.length) | 0];
    }
    if (c.cutter && rel > 0 && rel < c.cutAt && player.speed > c.v) {
      c.cutter = false;
      c.targetX = nearestLane(player.x);
    }
    const step = (c.weaver ? WEAVE_SPEED : CUT_SPEED) * dt;
    c.x += Math.max(-step, Math.min(step, c.targetX - c.x));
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

      this.steer(c, dt, rel, player);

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
