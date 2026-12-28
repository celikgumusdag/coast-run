import { CONFIG, PLAYER_Z } from '../../config/game';
import { LEVELS, type Level } from '../../config/levels';
import { defaultRandom, type Random } from '../../utils/random';
import type { PlayerCar } from '../PlayerCar';
import { closesRoad, isWall } from './opening';
import type { TrafficCar } from './TrafficCar';
import { TrafficFactory } from './TrafficFactory';

/** Cars further back than this are forgotten. */
const FORGET_BEHIND = 30_000;
/** Passing this close beside a car, at speed, is worth a bonus. */
const CLOSE = 0.5;
const FAST = CONFIG.MAX_SPEED * 0.6;
/** Seconds without a crash, before and after a close pass, that make it one. */
const CLEAN_BEFORE = 1.2;
const CLEAN_AFTER = 0.4;
/** A car coming up from behind waits this close until its way is clear. */
const FOLLOW_GAP = CONFIG.CAR_LENGTH + 150;
/** Traffic slows down for a car this close ahead in its lane. */
const QUEUE_GAP = CONFIG.CAR_LENGTH + 700;

/** Keeps the road populated, moves the traffic and detects collisions. */
export class TrafficManager {
  /** The level's traffic; a car the player passes is replaced further ahead. */
  cars: TrafficCar[] = [];
  /** Cars the player has passed. They drive on, and overtake a player who slows down. */
  passed: TrafficCar[] = [];
  /** Cars squeezed past, once it is certain that it went well. */
  closePasses = 0;
  level: Level = LEVELS.easy;
  private readonly factory: TrafficFactory;
  private sinceCrash = Number.POSITIVE_INFINITY;
  /** Seconds left before each of the latest close passes counts. */
  private pending: number[] = [];

  constructor(private readonly random: Random = defaultRandom) {
    this.factory = new TrafficFactory(random);
    this.reset();
  }

  set playerPaint(paint: string) {
    this.factory.playerPaint = paint;
  }

  reset(): void {
    // More cars share the same stretch of road, so they start closer together.
    this.passed = [];
    this.pending = [];
    this.sinceCrash = Number.POSITIVE_INFINITY;
    const gap = 32400 / this.level.cars;
    this.cars = Array.from({ length: this.level.cars }, (_, i) =>
      this.factory.create(5000 + i * gap, i, this.level),
    );
  }

  /** Returns true if the player hit a car during this step. */
  update(dt: number, player: PlayerCar): boolean {
    const all = this.all;
    this.sinceCrash += dt;
    let hit = this.updatePassed(dt, player, all);
    this.cars.forEach((car, i) => {
      car.z += this.pace(car, all) * dt;
      const gap = car.z - player.pos - PLAYER_Z;

      if (car.crash) {
        car.crash.time += dt;
        if (car.crash.time >= car.crash.duration) this.respawn(i, player);
        return;
      }

      if (this.drive(car, dt, gap, player)) hit = true;
      else this.notice(car, gap, player);

      if (car.z < player.pos) {
        this.passed.push(car);
        this.respawn(i, player);
      } else if (gap > 40000) {
        this.respawn(i, player);
      }
    });
    this.keepOpening(dt, player);
    this.countPasses(dt, hit);
    return hit;
  }

  /** Looks how close it is at the moment the two cars are side by side. */
  private notice(car: TrafficCar, gap: number, player: PlayerCar): void {
    if (gap > 0 || car.levelled) return;
    car.levelled = true;
    const close = Math.abs(car.x - player.x) < CLOSE;
    if (close && player.speed > FAST && this.sinceCrash > CLEAN_BEFORE) {
      this.pending.push(CLEAN_AFTER);
    }
  }

  /** Ramming through a group of cars is no close pass, so a crash cancels those just made. */
  private countPasses(dt: number, hit: boolean): void {
    if (hit) {
      this.sinceCrash = 0;
      this.pending = [];
    }
    this.pending = this.pending.map((left) => left - dt);
    this.closePasses = this.pending.filter((left) => left <= 0).length;
    this.pending = this.pending.filter((left) => left > 0);
  }

  private get all(): TrafficCar[] {
    return [...this.cars, ...this.passed];
  }

  /** A car about to complete a wall ahead of the player drops back instead. */
  private keepOpening(dt: number, player: PlayerCar): void {
    const all = this.all;
    for (const car of all) {
      const ahead = car.z > player.pos + PLAYER_Z;
      if (ahead && !car.crash && isWall(car, all)) car.z -= car.speed * dt * 0.7;
    }
  }

  /** Moves a new car further up the road until it leaves a lane free. */
  private placeAhead(car: TrafficCar): TrafficCar {
    const others = this.all.filter((other) => other !== car);
    while (closesRoad(car, [...others, car])) car.z += 500;
    return car;
  }

  /** As fast as it likes, or as the car in front of it lets it. */
  private pace(car: TrafficCar, all: readonly TrafficCar[]): number {
    let pace = car.speed;
    for (const other of all) {
      const gap = other.z - car.z;
      if (gap > 0 && gap < QUEUE_GAP && !other.crash && Math.abs(other.x - car.x) < 0.4) {
        pace = Math.min(pace, other.speed * (gap < CONFIG.CAR_LENGTH ? 0.6 : 1));
      }
    }
    return pace;
  }

  private updatePassed(dt: number, player: PlayerCar, all: readonly TrafficCar[]): boolean {
    let hit = false;
    this.passed = this.passed.filter((car) => {
      car.z += this.pace(car, all) * dt;
      const gap = car.z - player.pos - PLAYER_Z;

      if (car.crash) {
        car.crash.time += dt;
        return car.crash.time < car.crash.duration;
      }

      const comingUp = gap < 0 && gap > -PLAYER_Z && car.speed > player.speed;
      if (comingUp && Math.abs(car.x - player.x) < 0.45) {
        // Pull out to overtake, and don't drive through the player meanwhile.
        car.pullOut(dt, player.x);
        car.z = Math.min(car.z, player.pos + PLAYER_Z - FOLLOW_GAP);
      } else if (this.drive(car, dt, gap, player)) {
        hit = true;
      }
      return gap > -FORGET_BEHIND && gap <= 40000;
    });
    return hit;
  }

  /** Steers one car; returns true if the player runs into it. */
  private drive(car: TrafficCar, dt: number, gap: number, player: PlayerCar): boolean {
    const { targetX } = car;
    car.steer(dt, { gap, playerX: player.x, playerSpeed: player.speed });
    // No lane change that would shut the last way through.
    if (car.targetX !== targetX && closesRoad(car, this.all)) car.targetX = targetX;
    const touching =
      Math.abs(gap) < CONFIG.CAR_LENGTH && Math.abs(car.x - player.x) < CONFIG.CAR_WIDTH;
    if (!touching || player.speed <= car.speed) return false;
    this.collide(car, player);
    return true;
  }

  private collide(car: TrafficCar, player: PlayerCar): void {
    const direction = car.x >= player.x ? 1 : -1;
    player.crash();
    player.x += player.x < car.x ? -0.18 : 0.18;
    player.keepWithinLimit();
    car.crash = { time: 0, duration: 1.2, direction };
  }

  private respawn(index: number, player: PlayerCar): void {
    const z = player.pos + CONFIG.DRAW * CONFIG.SEG * (0.8 + this.random() * 0.5);
    this.cars[index] = this.placeAhead(this.factory.create(z, index, this.level));
  }
}
