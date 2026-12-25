import { isLevelName, type LevelName } from '../config/levels';

const KEYS = {
  bestKm: 'coast-best',
  fastestTime: 'coast-time',
  car: 'coast-car',
  level: 'coast-level',
} as const;

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

/** Records and choices kept between visits. Never throws (private mode, full quota). */
export class StorageService {
  constructor(private readonly store: () => KeyValueStore = () => localStorage) {}

  getBestKm(): number {
    return Number(this.read(KEYS.bestKm)) || 0;
  }

  setBestKm(km: number): void {
    this.write(KEYS.bestKm, String(km));
  }

  getFastestTime(level: LevelName): number {
    return Number(this.read(`${KEYS.fastestTime}-${level}`)) || 0;
  }

  setFastestTime(level: LevelName, seconds: number): void {
    this.write(`${KEYS.fastestTime}-${level}`, String(seconds));
  }

  getLevel(): LevelName {
    const level = this.read(KEYS.level);
    return isLevelName(level) ? level : 'easy';
  }

  setLevel(level: LevelName): void {
    this.write(KEYS.level, level);
  }

  getCar(): string | null {
    return this.read(KEYS.car);
  }

  setCar(id: string): void {
    this.write(KEYS.car, id);
  }

  private read(key: string): string | null {
    try {
      return this.store().getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      this.store().setItem(key, value);
    } catch {
      // Nothing to do: the game works without saved records.
    }
  }
}
