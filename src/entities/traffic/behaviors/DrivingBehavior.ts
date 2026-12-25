import type { TrafficCar } from '../TrafficCar';

export interface Surroundings {
  /** Gap from the player's car to this one; positive means ahead. */
  readonly gap: number;
  readonly playerX: number;
  readonly playerSpeed: number;
}

/** Strategy: decides where a traffic car wants to be, one instance per car. */
export interface DrivingBehavior {
  /** How fast it changes lanes, in road half-widths per second. */
  readonly laneSpeed: number;
  steer(car: TrafficCar, dt: number, surroundings: Surroundings): void;
}
