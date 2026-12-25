import { isLevelName } from '../config/levels';
import type { StorageService } from '../services/Storage';
import { findAll } from './dom';

/** Fastest finish per difficulty; a level is listed only once it has been finished. */
export class Records {
  private readonly cells = findAll('[data-fastest]');

  constructor(private readonly storage: StorageService) {}

  refresh(): void {
    for (const cell of this.cells) {
      const level = cell.dataset.fastest;
      if (!isLevelName(level)) continue;
      const time = this.storage.getFastestTime(level);
      if (cell.parentElement) cell.parentElement.hidden = time <= 0;
      cell.textContent = `${time.toFixed(1)} s`;
    }
  }
}
