import { CONFIG } from './Config.js';

export class StorageService {
  getBestKm() {
    try {
      return Number(localStorage.getItem(CONFIG.STORAGE_KEYS.BEST_KM)) || 0;
    } catch {
      return 0;
    }
  }

  setBestKm(km) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEYS.BEST_KM, String(km));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  getFastestTime() {
    try {
      return Number(localStorage.getItem(CONFIG.STORAGE_KEYS.FASTEST_TIME)) || 0;
    } catch {
      return 0;
    }
  }

  setFastestTime(seconds) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEYS.FASTEST_TIME, String(seconds));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  getLevel() {
    try {
      const level = localStorage.getItem(CONFIG.STORAGE_KEYS.LEVEL);
      return Object.hasOwn(CONFIG.LEVELS, level) ? level : 'easy';
    } catch {
      return 'easy';
    }
  }

  setLevel(level) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEYS.LEVEL, level);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  getPaint(fallback = '#ffd23f') {
    try {
      return localStorage.getItem(CONFIG.STORAGE_KEYS.PAINT) || fallback;
    } catch {
      return fallback;
    }
  }

  setPaint(hex) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEYS.PAINT, hex);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}
