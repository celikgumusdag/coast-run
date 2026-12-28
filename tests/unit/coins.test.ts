import { describe, expect, it } from 'vitest';
import { FINISH_DIST } from '../../src/config/game';
import { Coins } from '../../src/entities/Coins';

describe('Coins', () => {
  it('are taken once, by a car in their lane', () => {
    const coins = new Coins(() => 0.5); // always the middle lane
    const total = coins.onRoad(0, 60_000).length;
    expect(total).toBe(5);
    expect(coins.collect(0, 60_000, 0.65)).toBe(0);
    expect(coins.collect(0, 60_000, 0.1)).toBe(5);
    expect(coins.collect(0, 60_000, 0.1)).toBe(0);
    expect(coins.onRoad(0, 60_000)).toEqual([]);
    coins.reset();
    expect(coins.onRoad(0, 60_000)).toHaveLength(5);
  });

  it('are never missed between two frames', () => {
    const coins = new Coins(() => 0.5);
    const all = coins.onRoad(0, FINISH_DIST).length;
    let count = 0;
    for (let at = 0; at < FINISH_DIST; at += 731) {
      count += coins.collect(at, Math.min(at + 731, FINISH_DIST), 0);
    }
    expect(count).toBe(all);
    expect(all).toBeGreaterThan(200);
  });
});
