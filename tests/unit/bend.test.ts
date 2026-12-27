import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../src/config/game';
import { Track } from '../../src/entities/Track';
import { bendAt, updateBend } from '../../src/rendering/world/bend';

describe('the bend of the road', () => {
  it('is straight where the track is', () => {
    updateBend(new Track([[600, 0]]), 1234);
    expect(bendAt(-200)).toBe(0);
  });

  it('turns to the side of the curve, more with the distance', () => {
    const track = new Track([[400, 3]]);
    updateBend(track, 0);
    expect(bendAt(-50)).toBeGreaterThan(0);
    expect(bendAt(-150)).toBeGreaterThan(bendAt(-50) * 3);
  });

  it('moves smoothly while driving', () => {
    const track = new Track();
    let last: number | null = null;
    for (let pos = CONFIG.SEG * 60; pos < CONFIG.SEG * 160; pos += 40) {
      updateBend(track, pos);
      const now = bendAt(-60);
      if (last !== null) expect(Math.abs(now - last)).toBeLessThan(0.15);
      last = now;
    }
  });
});
