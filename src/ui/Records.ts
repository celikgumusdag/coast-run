import { isLevelName } from '../config/levels';
import type { StorageService } from '../services/Storage';
import { findAll } from './dom';

/** Most time left at the finish per difficulty; a level is listed only once it has been finished. */
export class Records {
  private readonly cells = findAll('[data-best]');

  constructor(private readonly storage: StorageService) {}

  refresh(): void {
    for (const cell of this.cells) {
      const level = cell.dataset.best;
      if (!isLevelName(level)) continue;
      const left = this.storage.getBestLeft(level);
      if (cell.parentElement) cell.parentElement.hidden = left <= 0;
      cell.textContent = `${left.toFixed(1)} s left`;
    }
  }
}
