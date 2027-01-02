import { describe, expect, it } from 'vitest';
import { FINISH_DIST } from '../../src/config/game';
import { inCoinRow } from '../../src/entities/Coins';
import { NosCans } from '../../src/entities/NosCans';

describe('NosCans', () => {
  it('are taken once, by a car in their lane', () => {
    const cans = new NosCans(() => 0.5); // always the middle lane
    const first = cans.onRoad(0, 45_000);
    expect(first).toHaveLength(1);
    expect(cans.collect(0, 45_000, 0.65)).toBe(0);
    expect(cans.collect(0, 45_000, 0.1)).toBe(1);
    expect(cans.collect(0, 45_000, 0.1)).toBe(0);
    cans.reset();
    expect(cans.onRoad(0, 45_000)).toHaveLength(1);
  });

  it('lie all along the route, clear of the coins', () => {
    const all = new NosCans().onRoad(0, FINISH_DIST);
    expect(all.length).toBeGreaterThan(20);
    expect(all.some((can) => inCoinRow(can.z))).toBe(false);
  });
});
