import { isLevelName, type LevelName } from '../config/levels';

const KEYS = {
  bestKm: 'coast-best',
  /** Times on the earlier 6 km route don't compare, so they are left behind. */
  fastestTime: 'coast-time-15km',
  car: 'coast-car',
  level: 'coast-level',
  money: 'coast-money',
  boughtCars: 'coast-bought',
  streak: 'coast-streak',
  lessons: 'coast-lessons',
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

  /** `null` until the first visit since cars have a price. */
  getMoney(): number | null {
    const money = this.read(KEYS.money);
    return money === null ? null : Number(money) || 0;
  }

  setMoney(amount: number): void {
    this.write(KEYS.money, String(amount));
  }

  getBoughtCars(): string[] {
    return this.read(KEYS.boughtCars)?.split(',').filter(Boolean) ?? [];
  }

  setBoughtCars(ids: readonly string[]): void {
    this.write(KEYS.boughtCars, ids.join(','));
  }

  /** The day of the last finished daily challenge, and how many days in a row that made. */
  getStreak(): { day: number; length: number } {
    const [day = 0, length = 0] = (this.read(KEYS.streak) ?? '').split('/').map(Number);
    return { day: day || 0, length: length || 0 };
  }

  setStreak({ day, length }: { day: number; length: number }): void {
    this.write(KEYS.streak, `${day}/${length}`);
  }

  /** How many hints for new players have been followed. */
  getLessons(): number {
    return Number(this.read(KEYS.lessons)) || 0;
  }

  setLessons(count: number): void {
    this.write(KEYS.lessons, String(count));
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
