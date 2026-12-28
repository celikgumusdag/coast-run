import type { LevelName } from '../config/levels';
import type { StorageService } from './Storage';

export interface FinishedRace {
  won: boolean;
  km: number;
  elapsed: number;
  level: LevelName;
}

/** Saves what a finished race achieved and returns the records to show. */
export function recordRace(storage: StorageService, { won, km, elapsed, level }: FinishedRace) {
  const previousBest = storage.getBestKm();
  if (km > previousBest) storage.setBestKm(km);

  let fastestTime = storage.getFastestTime(level);
  if (won) {
    fastestTime = fastestTime > 0 ? Math.min(elapsed, fastestTime) : elapsed;
    storage.setFastestTime(level, fastestTime);
  }
  return { bestKm: Math.max(previousBest, km), fastestTime };
}
