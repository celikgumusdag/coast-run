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

  getFastestTime(level) {
    try {
      return Number(localStorage.getItem(`${CONFIG.STORAGE_KEYS.FASTEST_TIME}-${level}`)) || 0;
    } catch {
      return 0;
    }
  }

  setFastestTime(level, seconds) {
    try {
      localStorage.setItem(`${CONFIG.STORAGE_KEYS.FASTEST_TIME}-${level}`, String(seconds));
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

  getCar() {
    try {
      return localStorage.getItem(CONFIG.STORAGE_KEYS.CAR);
    } catch {
      return null;
    }
  }

  setCar(id) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEYS.CAR, id);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
}
