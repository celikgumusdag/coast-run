import { describe, expect, it } from 'vitest';
import { Quality } from '../../src/rendering/Quality';

const run = (milliseconds: number, frames: number): Quality => {
  const quality = new Quality();
  for (let i = 1; i <= frames; i++) quality.measure(i * milliseconds);
  return quality;
};

describe('picture quality', () => {
  it('stays at its best on a device that keeps up', () => {
    expect(run(16.7, 2000).level.bloom).toBe(true);
  });

  it('steps down until a slow device has little left to draw', () => {
    expect(run(33, 100).level).toMatchObject({ bloom: false, shadows: true });
    expect(run(33, 2000).level.shadows).toBe(false);
  });

  it('does not count the time a tab was hidden', () => {
    expect(run(5000, 500).level.bloom).toBe(true);
  });

  it('reaches its lowest level within seconds on a very slow device', () => {
    expect(run(100, 65).level).toMatchObject({ bloom: false, shadows: false });
  });

  it('forgives a single long hitch', () => {
    const quality = run(16.7, 40);
    for (let i = 0; i < 100; i++) quality.measure(40 * 16.7 + 600 + i * 16.7);
    expect(quality.level.bloom).toBe(true);
    expect(quality.settled).toBe(true);
  });
});
