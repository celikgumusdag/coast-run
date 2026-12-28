import { LANES } from './lanes';
import type { TrafficCar } from './TrafficCar';

/**
 * Road length that always keeps one lane free: enough, at racing speed, to
 * steer from one side of the road to the other.
 */
export const OPENING_LENGTH = 3000;
/** How close, sideways, the player can pass a car without touching it. */
const CLEARANCE = 0.4;

/** True if the cars in the stretch starting at `rear` leave no lane to drive through. */
export function isWall(rear: TrafficCar, cars: readonly TrafficCar[]): boolean {
  // Asked for every car in every frame, so it makes no lists of its own.
  return LANES.every((lane) =>
    cars.some(
      (car) =>
        !car.crash && car.z >= rear.z && car.z - rear.z < OPENING_LENGTH && covers(car, lane),
    ),
  );
}

/** A car changing lanes counts everywhere between where it is and where it is heading. */
function covers({ x, targetX }: TrafficCar, lane: number): boolean {
  return lane > Math.min(x, targetX) - CLEARANCE && lane < Math.max(x, targetX) + CLEARANCE;
}

/** True if `car`, where it is or where it is heading, helps to close the road. */
export function closesRoad(car: TrafficCar, cars: readonly TrafficCar[]): boolean {
  return cars.some(
    (rear) => rear.z <= car.z && car.z - rear.z < OPENING_LENGTH && isWall(rear, cars),
  );
}
