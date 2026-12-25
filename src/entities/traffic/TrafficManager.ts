import { CONFIG, PLAYER_Z } from '../../config/game';
import { LEVELS, type Level } from '../../config/levels';
import { defaultRandom, type Random } from '../../utils/random';
import type { PlayerCar } from '../PlayerCar';
import type { TrafficCar } from './TrafficCar';
import { TrafficFactory } from './TrafficFactory';

/** Keeps the road populated, moves the traffic and detects collisions. */
export class TrafficManager {
  cars: TrafficCar[] = [];
  level: Level = LEVELS.easy;
  private readonly factory: TrafficFactory;

  constructor(private readonly random: Random = defaultRandom) {
    this.factory = new TrafficFactory(random);
    this.reset();
  }

  set playerPaint(paint: string) {
    this.factory.playerPaint = paint;
  }

  reset(): void {
    // More cars share the same stretch of road, so they start closer together.
    const gap = 32400 / this.level.cars;
    this.cars = Array.from({ length: this.level.cars }, (_, i) =>
      this.factory.create(5000 + i * gap, i, this.level),
    );
  }

  /** Changes difficulty mid-race; extra cars join out of sight. */
  setLevel(level: Level, player: PlayerCar): void {
    this.level = level;
    while (this.cars.length < level.cars) {
      const z = player.pos + CONFIG.DRAW * CONFIG.SEG * (1 + this.random() * 1.5);
      this.cars.push(this.factory.create(z, this.cars.length, level));
    }
  }

  /** Returns true if the player hit a car during this step. */
  update(dt: number, player: PlayerCar): boolean {
    let hit = false;
    this.cars.forEach((car, i) => {
      car.z += car.speed * dt;
      const gap = car.z - player.pos - PLAYER_Z;

      if (car.crash) {
        car.crash.time += dt;
        if (car.crash.time >= car.crash.duration) this.respawn(i, player);
        return;
      }

      car.steer(dt, { gap, playerX: player.x, playerSpeed: player.speed });

      if (Math.abs(gap) < 220 && Math.abs(car.x - player.x) < 0.4 && player.speed > car.speed) {
        this.collide(car, player);
        hit = true;
      }

      if (car.z < player.pos || gap > 40000) this.respawn(i, player);
    });
    return hit;
  }

  private collide(car: TrafficCar, player: PlayerCar): void {
    const direction = car.x >= player.x ? 1 : -1;
    player.speed = car.speed * 0.5;
    player.x += player.x < car.x ? -0.18 : 0.18;
    player.shake = 14;
    car.crash = { time: 0, duration: 1.2, direction };
  }

  private respawn(index: number, player: PlayerCar): void {
    const z = player.pos + CONFIG.DRAW * CONFIG.SEG * (0.8 + this.random() * 0.5);
    this.cars[index] = this.factory.create(z, index, this.level);
  }
}
