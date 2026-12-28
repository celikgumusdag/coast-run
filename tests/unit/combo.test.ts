import { describe, expect, it } from 'vitest';
import { Combo } from '../../src/app/Combo';

describe('Combo', () => {
  it('pays a little more for every feat, and much more at 3, 5 and 10', () => {
    const combo = new Combo();
    const paid = Array.from({ length: 15 }, () => combo.add(20));
    expect(paid.slice(0, 5).map(({ pay }) => pay)).toEqual([20, 22, 24, 26, 28]);
    expect(paid.at(-1)?.pay).toBe(40); // never more than double
    const bonuses = paid.map(({ bonus }) => bonus);
    expect(bonuses).toEqual([0, 0, 10, 0, 30, 0, 0, 0, 0, 100, 0, 0, 0, 0, 100]);
  });

  it('ends after three seconds, but not in the middle of a drift', () => {
    const combo = new Combo();
    combo.add(10);
    combo.tick(2.9, false);
    combo.add(10);
    expect(combo.count).toBe(2);
    combo.tick(2.9, false);
    combo.tick(5, true);
    expect(combo.count).toBe(2);
    combo.tick(0.2, false);
    expect(combo.count).toBe(0);
    expect(combo.best).toBe(2);
    expect(combo.add(10)).toEqual({ pay: 10, bonus: 0 });
  });

  it('ends in a crash', () => {
    const combo = new Combo();
    combo.add(10);
    combo.stop();
    expect(combo.count).toBe(0);
  });
});
