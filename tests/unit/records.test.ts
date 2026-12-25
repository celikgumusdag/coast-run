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
  it('keeps the fastest finish per difficulty', () => {
    const storage = memoryStorage();
    const race = { won: true, km: 6, level: 'easy', counts: true } as const;
    recordRace(storage, { ...race, elapsed: 90 });
    expect(recordRace(storage, { ...race, elapsed: 95 }).fastestTime).toBe(90);
    expect(storage.getFastestTime('hard')).toBe(0);
  });

  it('records nothing for Toddler Mode', () => {
    const storage = memoryStorage();
    recordRace(storage, { won: true, km: 10, elapsed: 200, level: 'easy', counts: false });
    expect(storage.getBestKm()).toBe(0);
    expect(storage.getFastestTime('easy')).toBe(0);
  });
});
