import type { LevelName } from '../config/levels';
import type { StorageService } from './Storage';

export interface FinishedRace {
  won: boolean;
  km: number;
  elapsed: number;
  level: LevelName;
  /** Toddler Mode runs never count as records. */
  counts: boolean;
}

/** Saves what a finished race achieved and returns the records to show. */
export function recordRace(
  storage: StorageService,
  { won, km, elapsed, level, counts }: FinishedRace,
) {
  const previousBest = storage.getBestKm();
  if (counts && km > previousBest) storage.setBestKm(km);

  let fastestTime = storage.getFastestTime(level);
  if (won && counts) {
    fastestTime = fastestTime > 0 ? Math.min(elapsed, fastestTime) : elapsed;
    storage.setFastestTime(level, fastestTime);
  }
  return { bestKm: Math.max(previousBest, km), fastestTime };
}
