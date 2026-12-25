import { CONFIG } from '../config/game';
import { LEVELS, TODDLER_STAGES } from '../config/levels';
import { GameMode, type World } from './GameMode';

/** No clock, no penalty, no brake: drive to 10 km while the traffic slowly toughens. */
export class ToddlerMode extends GameMode {
  readonly endless = true;
  readonly finish = CONFIG.TODDLER_FINISH_KM * 1000 * CONFIG.METERS_PER_UNIT;

  protected override directTraffic({ player, traffic }: World): void {
    const stage = TODDLER_STAGES.findLast(([km]) => player.distanceKm >= km);
    if (!stage) return;
    const level = LEVELS[stage[1]];
    if (traffic.level !== level) traffic.setLevel(level, player);
  }
}
