import { describe, expect, it } from 'vitest';
import { PlayerCar } from '../../src/entities/PlayerCar';
import type { Track } from '../../src/entities/Track';
import type { Control } from '../../src/input/InputState';

const straight = { curveAt: () => 0 } as unknown as Track;

const speedAfter = (keys: Partial<Record<Control, boolean>>, touch = false): number => {
  const player = new PlayerCar({ id: 'test', name: 'Test', traffic: '#000' });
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

  it('still brakes', () => {
    expect(speedAfter({ left: true, down: true })).toBeLessThan(6000);
  });

  it('speeds up again once the key is released', () => {
    expect(speedAfter({ up: true })).toBeGreaterThan(6000);
  });
});
