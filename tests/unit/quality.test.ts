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
});
