import { describe, expect, it } from 'vitest';
import { CHALLENGES, challengeReward } from '../../src/config/challenges';
import { isPortal } from '../../src/config/portal';
import { DailyChallenge } from '../../src/services/DailyChallenge';
import { StorageService } from '../../src/services/Storage';

const perfect = { won: true, km: 15, cash: 2000, crashes: 0, nosUses: 20, toddler: false };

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
    const week = [1, 2, 3, 4, 5, 6, 7].map((day) => on(day).challenge);
    expect(new Set(week).size).toBe(CHALLENGES.length);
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

  it('is not for Toddler Mode, nor for a race that misses it', () => {
    const on = setUp();
    expect(on(1).finish({ ...perfect, toddler: true })).toBe(0);
    const poor = { won: false, km: 1, cash: 0, crashes: 9, nosUses: 0, toddler: false };
    for (let day = 1; day <= 7; day++) expect(on(day).finish(poor)).toBe(0);
  });

  it('stops growing after a week', () => {
    expect(challengeReward(30)).toBe(challengeReward(7));
  });
});

describe('isPortal', () => {
  it('knows CrazyGames, by its own address or by the page around the game', () => {
    expect(isPortal('coast-run.game-files.crazygames.com')).toBe(true);
    expect(isPortal('www.crazygames.co.id')).toBe(true);
    expect(isPortal('files.example.com', 'https://www.crazygames.com/game/coast-run')).toBe(true);
    expect(isPortal('celikgumusdag.github.io', 'https://github.com/')).toBe(false);
    expect(isPortal('notcrazygames.com')).toBe(false);
    expect(isPortal('localhost')).toBe(false);
  });
});
