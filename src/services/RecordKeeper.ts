import type { LevelName } from '../config/levels';
import type { StorageService } from './Storage';

export interface FinishedRace {
  won: boolean;
  km: number;
  /** Seconds left on the clock at the finish. */
  left: number;
  level: LevelName;
}

export interface RecordResult {
  /** The best before this race: seconds left after a win, otherwise kilometres. 0 if there was none. */
  readonly previous: number;
  readonly isRecord: boolean;
}

/**
 * Saves what a finished race achieved. A win is judged by the time left, not by the time taken:
 * that also counts the crashes, which each cost a second, and the hourglasses.
 */
export function recordRace(
  storage: StorageService,
  { won, km, left, level }: FinishedRace,
): RecordResult {
  const bestKm = storage.getBestKm();
  if (km > bestKm) storage.setBestKm(km);
  if (!won) return { previous: bestKm, isRecord: km > bestKm };

  const bestLeft = storage.getBestLeft(level);
  if (left > bestLeft) storage.setBestLeft(level, left);
  return { previous: bestLeft, isRecord: left > bestLeft };
}
