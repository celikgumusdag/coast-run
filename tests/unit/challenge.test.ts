import { describe, expect, it } from 'vitest';
import { CHALLENGES, challengeReward } from '../../src/config/challenges';
import { DailyChallenge } from '../../src/services/DailyChallenge';
import { StorageService } from '../../src/services/Storage';

const perfect = { won: true, km: 15, cash: 2000, crashes: 0, nosUses: 20, combo: 9 };

function setUp() {
  const data = new Map<string, string>();
  const storage = new StorageService(() => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }));
  return (day: number, hour = 12) =>
    new DailyChallenge(storage, () => new Date(2027, 0, day, hour));
}

describe('DailyChallenge', () => {
  it('changes at midnight and stays the same during the day', () => {
    const on = setUp();
    expect(on(5, 0).challenge).toBe(on(5, 23).challenge);
    const all = CHALLENGES.map((_, day) => on(day + 1).challenge);
    expect(new Set(all).size).toBe(CHALLENGES.length);
  });

  it('pays once a day, and more for every day in a row', () => {
    const on = setUp();
    expect(on(1).finish(perfect)).toBe(challengeReward(1));
    expect(on(1).finish(perfect)).toBe(0);
    expect(on(1).done).toBe(true);
    expect(on(2).finish(perfect)).toBe(challengeReward(2));
    expect(on(4).streak).toBe(1); // a day was missed
    expect(on(4).finish(perfect)).toBe(challengeReward(1));
  });

  it('pays nothing for a race that misses it', () => {
    const on = setUp();
    const poor = { won: false, km: 1, cash: 0, crashes: 9, nosUses: 0, combo: 1 };
    for (let day = 1; day <= CHALLENGES.length; day++) expect(on(day).finish(poor)).toBe(0);
  });

  it('stops growing after a week', () => {
    expect(challengeReward(30)).toBe(challengeReward(7));
  });
});
