import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../src/config/game';
import { STATS } from '../../src/config/stats';
import type { Track } from '../../src/entities/Track';
import type { Control } from '../../src/input/InputState';
import { testCar } from './helpers';

const straight = { curveAt: () => 0 } as unknown as Track;

const speedAfter = (keys: Partial<Record<Control, boolean>>, touch = false): number => {
  const player = testCar();
  player.speed = 6000;
  player.update(0.1, { keys, touch }, straight);
  return player.speed;
};

describe('speed while steering', () => {
  it.each(['left', 'right'] as const)('stays the same with %s held', (side) => {
    expect(speedAfter({ [side]: true })).toBe(6000);
    expect(speedAfter({ [side]: true, up: true })).toBe(6000);
    expect(speedAfter({ [side]: true }, true)).toBe(6000);
  });

  it('gives way to nitrous', () => {
    expect(speedAfter({ left: true, nos: true })).toBeGreaterThan(6000);
  });

  it('speeds up again once the key is released', () => {
    expect(speedAfter({ up: true })).toBeGreaterThan(6000);
  });
});

/** Drives for a number of seconds and returns the car. */
const drive = (
  car: keyof typeof STATS,
  seconds: number,
  keys: Partial<Record<Control, boolean>>,
) => {
  const player = testCar(car);
  for (let i = 0; i < seconds * 60; i++) player.update(1 / 60, { keys, touch: false }, straight);
  return player;
};

describe('the cars', () => {
  const ids = Object.keys(STATS) as (keyof typeof STATS)[];

  it.each(ids)('%s reaches its speed limit and stays there', (id) => {
    expect(drive(id, 60, { up: true }).speedKmh).toBe(STATS[id].speed);
  });

  it('get faster and stronger one after the other', () => {
    const limits = ids.map((id) => STATS[id].speed);
    expect(limits).toEqual([...new Set(limits)].sort((a, b) => a - b));
    const left = ids.map((id) => {
      const player = testCar(id);
      player.speed = 10_000;
      player.crash();
      return player.speed;
    });
    expect(left).toEqual([...left].sort((a, b) => a - b));
    expect(left[0]).toBeLessThan(1000);
    expect(left.at(-1)).toBeCloseTo(7000);
  });
});

describe('nitrous', () => {
  it('goes past the speed limit until the bottle is empty, then slows down again', () => {
    const player = drive('muscle', 40, { up: true });
    const input = { keys: { up: true, nos: true }, touch: false };
    for (let i = 0; i < 60; i++) player.update(1 / 60, input, straight);
    expect(player.speedKmh).toBeGreaterThan(STATS.muscle.speed + 30);
    for (let i = 0; i < 90; i++) player.update(1 / 60, input, straight);
    expect(player.burning).toBe(false);
    for (let i = 0; i < 150; i++) {
      player.update(1 / 60, { keys: { up: true }, touch: false }, straight);
    }
    expect(player.speedKmh).toBe(STATS.muscle.speed);
  });

  it('fills up again, and needs a little in the bottle to light', () => {
    const player = testCar();
    player.nos = 0;
    player.update(CONFIG.NOS_REFILL * 0.1, { keys: { nos: true }, touch: false }, straight);
    expect(player.burning).toBe(false);
    player.update(CONFIG.NOS_REFILL, { keys: {}, touch: false }, straight);
    expect(player.nos).toBe(1);
  });
});
