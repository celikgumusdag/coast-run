import { describe, expect, it } from 'vitest';
import { StorageService } from '../../src/services/Storage';

describe('StorageService', () => {
  it('falls back to Easy and empty records', () => {
    const storage = new StorageService(() => ({ getItem: () => 'nonsense', setItem: () => {} }));
    expect(storage.getLevel()).toBe('easy');
    expect(storage.getBestKm()).toBe(0);
  });

  it('survives a browser that blocks storage', () => {
    const storage = new StorageService(() => {
      throw new Error('blocked');
    });
    expect(() => storage.setCar('van')).not.toThrow();
    expect(storage.getCar()).toBeNull();
  });
});
