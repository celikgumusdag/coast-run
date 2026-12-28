import { describe, expect, it } from 'vitest';
import { Lessons } from '../../src/app/Lessons';
import { StorageService } from '../../src/services/Storage';

function setUp() {
  const data = new Map<string, string>();
  const storage = new StorageService(() => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }));
  return () => new Lessons(storage);
}
const still = { speedKmh: 0, burning: false, drifting: false, input: { keys: {}, touch: false } };

describe('Lessons', () => {
  it('waits until the player has done what the hint says', () => {
    const lessons = setUp()();
    expect(lessons.step(1, still)).toContain('to drive');
    expect(lessons.step(60, still)).toContain('to drive');
    expect(lessons.step(1, { ...still, speedKmh: 120 })).toContain('Steer');
    // Steering already, but the hint has only just come up.
    const steering = { ...still, input: { keys: { left: true }, touch: false } };
    expect(lessons.step(0.1, steering)).toContain('Steer');
    expect(lessons.step(2, still)).toContain('NOS');
  });

  it('names the buttons on a touch screen', () => {
    const touch = { ...still, input: { keys: {}, touch: true } };
    expect(setUp()().step(1, touch)).toContain('Just steer');
  });

  it('teaches everything once, also over several visits', () => {
    const open = setUp();
    const all = {
      speedKmh: 200,
      burning: true,
      drifting: true,
      input: { keys: { left: true }, touch: false },
    };
    const first = open();
    first.step(2, all);
    const second = open();
    expect(second.step(0.1, still)).toContain('Steer');
    for (let i = 0; i < 5; i++) second.step(4, all);
    expect(second.step(1, all)).toBe('');
    expect(open().step(1, all)).toBe('');
  });
});
