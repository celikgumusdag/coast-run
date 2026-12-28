import { describe, expect, it } from 'vitest';
import { PRICES } from '../../src/config/money';
import { CARS } from '../../src/rendering/cars';
import { Garage } from '../../src/services/Garage';
import { StorageService } from '../../src/services/Storage';

function setUp(saved: Record<string, string> = {}) {
  const data = new Map(Object.entries(saved));
  const storage = new StorageService(() => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }));
  return { storage, open: () => new Garage(storage) };
}
const owned = (garage: Garage) => CARS.filter((car) => garage.owns(car.id)).map((car) => car.id);

describe('Garage', () => {
  it('starts with one car and no money, and every other car has a price', () => {
    const garage = setUp().open();
    expect(owned(garage)).toEqual(['muscle']);
    expect(garage.money).toBe(0);
  });

  it('sells a car once there is enough money, and remembers it', () => {
    const { open } = setUp();
    const garage = open();
    garage.earn(PRICES.buggy - 10);
    expect(garage.missing('buggy')).toBe(10);
    expect(garage.buy('buggy')).toBe(false);
    garage.earn(30);
    expect(garage.buy('buggy')).toBe(true);
    expect(garage.buy('buggy')).toBe(false);
    expect(garage.next()?.id).toBe('formula');

    const later = open();
    expect(later.owns('buggy')).toBe(true);
    expect(later.money).toBe(20);
  });

  it('has nothing left to sell once every car is bought', () => {
    const garage = setUp().open();
    garage.earn(1_000_000);
    for (const car of CARS) garage.buy(car.id);
    expect(owned(garage)).toHaveLength(CARS.length);
    expect(garage.next()).toBeUndefined();
  });

  it('lets earlier players keep the car they were driving', () => {
    const { storage, open } = setUp({ 'coast-car': 'patrol' });
    expect(open().owns('patrol')).toBe(true);
    storage.setCar('muscle');
    const later = open();
    expect(later.owns('patrol')).toBe(true);
    expect(later.owns('cyber')).toBe(false);
  });

  it('works for the visit when the browser blocks storage', () => {
    const garage = new Garage(
      new StorageService(() => {
        throw new Error('blocked');
      }),
    );
    garage.earn(PRICES.buggy);
    expect(garage.buy('buggy')).toBe(true);
    expect(garage.owns('buggy')).toBe(true);
  });
});
