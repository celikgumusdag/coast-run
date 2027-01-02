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

describe('steering', () => {
  it('has weight: the car takes up a new direction and lets go of it gradually', () => {
    const player = testCar();
    player.speed = 9000;
    const right = { keys: { right: true }, touch: false };
    player.update(1 / 60, right, straight);
    const first = player.sway;
    for (let i = 0; i < 20; i++) player.update(1 / 60, right, straight);
    expect(first).toBeGreaterThan(0);
    expect(player.sway).toBeGreaterThan(first * 3);
    const { x } = player;
    for (let i = 0; i < 40; i++) player.update(1 / 60, { keys: {}, touch: false }, straight);
    expect(player.x).toBeGreaterThan(x);
    expect(player.x - x).toBeLessThan(0.25); // well within a lane
    expect(player.sway).toBeCloseTo(0, 1);
  });
});

describe('drifting', () => {
  const bend = { curveAt: () => 4 } as unknown as Track;
  const slide = (seconds: number, side: Control, track = bend) => {
    const player = testCar();
    Object.assign(player, { speed: 10_000, nos: 0 });
    for (let i = 0; i < seconds * 60; i++) {
      player.x = 0;
      player.update(1 / 60, { keys: { [side]: true }, touch: false }, track);
    }
    return player;
  };

  it('starts when the wheel is held into a fast bend, and only then', () => {
    expect(slide(0.1, 'right').drifting).toBe(false);
    expect(slide(1, 'right').drifting).toBe(true);
    expect(slide(1, 'right').slip).toBeGreaterThan(0.3);
    expect(slide(1, 'left').drifting).toBe(false);
    expect(slide(1, 'right', straight).drifting).toBe(false);
  });

  it('covers the road half as fast again, and not after a crash', () => {
    const player = slide(2, 'right');
    const before = player.pos;
    player.x = 0;
    player.update(1 / 60, { keys: { right: true }, touch: false }, bend);
    expect((player.pos - before) * 60).toBeCloseTo(player.speed * 1.5, -2);
    expect(player.speedKmh).toBeGreaterThan(slide(2, 'right', straight).speedKmh * 1.4);
    player.crash();
    expect(player.speedKmh).toBeLessThan(200);
  });

  it('fills the nitrous faster', () => {
    expect(slide(2, 'right').nos).toBeGreaterThan(slide(2, 'left').nos * 2);
  });

  it('is not slowed by a crash while nitrous burns', () => {
    const player = testCar();
    player.speed = 9000;
    player.update(1 / 60, { keys: { nos: true }, touch: false }, straight);
    const { speed } = player;
    player.crash();
    expect(player.speed).toBe(speed);
    expect(player.burning).toBe(true);
  });

  it('is handed out once when it ends, but not after a crash', () => {
    const end = (player: ReturnType<typeof slide>) => {
      for (let i = 0; i < 40; i++) player.update(1 / 60, { keys: {}, touch: false }, straight);
      return player.takeDrift();
    };
    const good = slide(1.5, 'right');
    expect(good.takeDrift()).toBe(0);
    expect(end(good)).toBeGreaterThan(1);
    expect(good.takeDrift()).toBe(0);
    const bad = slide(1.5, 'right');
    bad.crash();
    expect(end(bad)).toBe(0);
  });
});

describe('the grass', () => {
  it('stops nitrous, also in the fastest car', () => {
    const player = testCar('patrol');
    Object.assign(player, { speed: 18_000, x: 1.3 });
    const input = { keys: { up: true, nos: true }, touch: false };
    for (let i = 0; i < 30; i++) player.update(1 / 60, input, straight);
    expect(player.burning).toBe(false);
    expect(player.speed).toBeLessThan(18_000 * 0.7);
  });
});
