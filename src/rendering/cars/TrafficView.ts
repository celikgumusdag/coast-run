import { Group } from 'three';
import type { TrafficCar } from '../../entities/traffic/TrafficCar';
import { ROAD, toMetres } from '../world/units';
import type { CarId } from '.';
import { CarView, isShaped } from './CarView';

/** Traffic is a mix of the everyday cars. */
const TYPES: readonly CarId[] = ['muscle', 'van', 'supercar', 'pickup', 'offroad', 'beetle'];
const AHEAD = 300;
const BEHIND = 14;

/** Shows the traffic. Views are used again for the next car of the same type. */
export class TrafficView {
  readonly group = new Group();
  private readonly shown = new Map<TrafficCar, { type: CarId; view: CarView }>();
  private readonly spare = new Map<CarId, CarView[]>();
  private readonly types = new WeakMap<TrafficCar, CarId>();
  private readonly made = new Set<CarId>();
  private turn = 0;

  constructor(private readonly calm: boolean) {}

  /** `playerId`: nobody else drives the player's car. */
  update(cars: Iterable<TrafficCar>, pos: number, playerId: CarId): void {
    const present = new Set<TrafficCar>();
    let shaped = false;
    for (const car of cars) {
      const z = toMetres(pos - car.z);
      if (z > BEHIND || z < -AHEAD) continue;
      const type = this.typeOf(car, playerId);
      // New shapes come one per picture, so the first picture does not wait for all.
      if (!isShaped(type)) {
        if (shaped) continue;
        shaped = true;
      }
      present.add(car);
      const view = this.viewFor(car, type);
      view.moveTo(car.x * ROAD, z);
      view.simplify(-z);
      if (car.crash) {
        const { time, duration, direction } = car.crash;
        view.tumble(Math.min(1, time / duration), direction, this.calm);
      } else {
        view.settle();
      }
    }
    for (const [car, { type, view }] of this.shown) {
      if (present.has(car)) continue;
      this.shown.delete(car);
      view.group.visible = false;
      this.spare.set(type, [...(this.spare.get(type) ?? []), view]);
    }
  }

  /** Readies one type that has not been on the road yet; null when all have. */
  prepare(): CarView | null {
    const type = TYPES.find((id) => !this.made.has(id));
    if (!type) return null;
    const view = this.make(type);
    view.group.visible = false;
    this.spare.set(type, [...(this.spare.get(type) ?? []), view]);
    return view;
  }

  private typeOf(car: TrafficCar, playerId: CarId): CarId {
    const known = this.types.get(car);
    if (known) return known;
    const types = TYPES.filter((id) => id !== playerId);
    const type = types[this.turn++ % types.length] ?? 'van';
    this.types.set(car, type);
    return type;
  }

  private viewFor(car: TrafficCar, type: CarId): CarView {
    const known = this.shown.get(car);
    if (known) return known.view;
    const view = this.spare.get(type)?.pop() ?? this.make(type);
    view.repaint(car.color);
    view.group.visible = true;
    this.shown.set(car, { type, view });
    return view;
  }

  private make(type: CarId): CarView {
    this.made.add(type);
    const view = new CarView(type, false);
    this.group.add(view.group);
    return view;
  }
}
