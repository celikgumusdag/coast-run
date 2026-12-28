import type { RaceSession } from '../app/RaceSession';
import { CONFIG, FINISH_DIST } from '../config/game';
import { LEVELS, TODDLER_STAGES } from '../config/levels';
import { GameMode, type Outcome, type World } from './GameMode';

const SHORT_FINISH = CONFIG.TODDLER_FINISH_KM * 1000 * CONFIG.METERS_PER_UNIT;

/** No clock, no penalty, no nitrous, no grass: drive to 10 km while the traffic slowly toughens. */
export class ToddlerMode extends GameMode {
  readonly endless = true;
  finish = SHORT_FINISH;

  /** Someone who runs out of time late in a race gets that race's own finish line. */
  startFrom(position: number): void {
    const near = position > SHORT_FINISH - 3000 * CONFIG.METERS_PER_UNIT;
    this.finish = near ? FINISH_DIST : SHORT_FINISH;
  }

  override step(dt: number, session: RaceSession, world: World): Outcome {
    world.player.limit = CONFIG.TODDLER_ROAD_LIMIT;
    // Small children keep their finger on the fish; the car should still get going.
    world.player.gasWhileSteering = true;
    world.player.hasNos = false;
    return super.step(dt, session, world);
  }

  protected override directTraffic({ player, traffic }: World): void {
    const stage = TODDLER_STAGES.findLast(([km]) => player.distanceKm >= km);
    if (!stage) return;
    const level = LEVELS[stage[1]];
    if (traffic.level !== level) traffic.setLevel(level, player);
  }
}
