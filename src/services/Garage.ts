import { PRICES } from '../config/money';
import { CARS, type Car, type CarId, findCar } from '../rendering/cars';
import type { StorageService } from './Storage';

/** The player's dollars and the cars they own. */
export class Garage {
  private balance: number;
  private readonly bought: Set<string>;

  constructor(private readonly storage: StorageService) {
    // Before cars had a price all of them were free: keep the one someone already drives.
    if (storage.getMoney() === null) {
      const driven = storage.getCar();
      if (driven) storage.setBoughtCars([driven]);
      storage.setMoney(0);
    }
    this.balance = storage.getMoney() ?? 0;
    this.bought = new Set(storage.getBoughtCars());
  }

  get money(): number {
    return this.balance;
  }

  owns(id: CarId): boolean {
    return PRICES[id] === 0 || this.bought.has(id);
  }

  /** Dollars still missing for a car. */
  missing(id: CarId): number {
    return Math.max(0, PRICES[id] - this.balance);
  }

  /** Saved at once, so that leaving a race halfway costs nothing. */
  earn(amount: number): void {
    this.balance += amount;
    this.storage.setMoney(this.balance);
  }

  /** Returns false if the car is already owned or too expensive. */
  buy(id: CarId): boolean {
    if (this.owns(id) || this.missing(id) > 0) return false;
    this.bought.add(id);
    this.storage.setBoughtCars([...this.bought]);
    this.earn(-PRICES[id]);
    return true;
  }

  /** The car to start with: the last one driven. */
  drivenCar(): Car {
    const car = findCar(this.storage.getCar());
    return this.owns(car.id) ? car : CARS[0];
  }

  /** The cheapest car still for sale. */
  next(): Car | undefined {
    return CARS.filter((car) => !this.owns(car.id)).sort((a, b) => PRICES[a.id] - PRICES[b.id])[0];
  }
}
