import { Group } from 'three';
import type { TrafficCar } from '../../entities/traffic/TrafficCar';
import { ROAD, toMetres } from '../world/units';
import type { CarId } from '.';
import { CarView } from './CarView';

/** Traffic is a mix of the everyday cars. */
const TYPES: readonly CarId[] = ['muscle', 'van', 'supercar', 'pickup', 'offroad', 'beetle'];
const AHEAD = 300;
const BEHIND = 14;

/** Shows the traffic. Views are used again for the next car of the same type and colour. */
export class TrafficView {
  readonly group = new Group();
  private readonly shown = new Map<TrafficCar, { key: string; view: CarView }>();
  private readonly spare = new Map<string, CarView[]>();
  private readonly types = new WeakMap<TrafficCar, CarId>();
  private turn = 0;

  constructor(private readonly calm: boolean) {}

  /** `playerId`: nobody else drives the player's car. */
  update(cars: Iterable<TrafficCar>, pos: number, playerId: CarId): void {
    const present = new Set<TrafficCar>();
    for (const car of cars) {
      const z = toMetres(pos - car.z);
      if (z > BEHIND || z < -AHEAD) continue;
      present.add(car);
      const view = this.viewFor(car, playerId);
      view.moveTo(car.x * ROAD, z);
      if (car.crash) {
        const { time, duration, direction } = car.crash;
        view.tumble(Math.min(1, time / duration), direction, this.calm);
      } else {
        view.settle();
      }
    }
    for (const [car, { key, view }] of this.shown) {
      if (present.has(car)) continue;
      this.shown.delete(car);
      view.group.visible = false;
      this.spare.set(key, [...(this.spare.get(key) ?? []), view]);
    }
  }

  private viewFor(car: TrafficCar, playerId: CarId): CarView {
    const known = this.shown.get(car);
    if (known) return known.view;
    let type = this.types.get(car);
    if (!type) {
      const types = TYPES.filter((id) => id !== playerId);
      type = types[this.turn++ % types.length] ?? 'van';
      this.types.set(car, type);
    }
    const key = `${type} ${car.color}`;
    const view = this.spare.get(key)?.pop() ?? this.make(type, car.color);
    view.group.visible = true;
    this.shown.set(car, { key, view });
    return view;
  }

  private make(type: CarId, color: string): CarView {
    const view = new CarView(type, false, color);
    this.group.add(view.group);
    return view;
  }
}
