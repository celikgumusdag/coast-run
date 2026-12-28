import { describe, expect, it } from 'vitest';
import { recordRace } from '../../src/services/RecordKeeper';
import { StorageService } from '../../src/services/Storage';

function memoryStorage() {
  const data = new Map<string, string>();
  return new StorageService(() => ({
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }));
}

describe('recordRace', () => {
  it('keeps the most time left per difficulty, and says when it is beaten', () => {
    const storage = memoryStorage();
    const race = { won: true, km: 15, level: 'easy' } as const;
    expect(recordRace(storage, { ...race, left: 40 })).toEqual({ previous: 0, isRecord: true });
    expect(recordRace(storage, { ...race, left: 30 })).toEqual({ previous: 40, isRecord: false });
    expect(recordRace(storage, { ...race, left: 55 })).toEqual({ previous: 40, isRecord: true });
    expect(storage.getBestLeft('easy')).toBe(55);
    expect(storage.getBestLeft('hard')).toBe(0);
  });

  it('judges a race that was not finished by its distance', () => {
    const storage = memoryStorage();
    const race = { won: false, left: 0, level: 'easy' } as const;
    recordRace(storage, { ...race, km: 4 });
    expect(recordRace(storage, { ...race, km: 3 })).toEqual({ previous: 4, isRecord: false });
    expect(recordRace(storage, { ...race, km: 5 })).toEqual({ previous: 4, isRecord: true });
  });
});
