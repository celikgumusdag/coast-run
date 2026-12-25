import { CONFIG } from '../../config/game';
import type { Level } from '../../config/levels';
import { PAINTS } from '../../config/paints';
import { pick, type Random } from '../../utils/random';
import { Cruise } from './behaviors/Cruise';
import { CutIn } from './behaviors/CutIn';
import type { DrivingBehavior } from './behaviors/DrivingBehavior';
import { Weave } from './behaviors/Weave';
import { LANES } from './lanes';
import { TrafficCar } from './TrafficCar';

/** Builds traffic cars with a lane, speed, color and driving style. */
export class TrafficFactory {
  /** The player's color, which traffic avoids. */
  playerPaint = '';

  constructor(private readonly random: Random) {}

  create(z: number, index: number, { weave, cut }: Level): TrafficCar {
    const x = pick(LANES, this.random);
    const roll = this.random();
    const wait = 0.5 + this.random() * 2;
    const cutRange = 3500 + this.random() * 3000;
    const speed = CONFIG.MAX_SPEED * (0.25 + this.random() * 0.3);

    const behavior: DrivingBehavior =
      roll < cut
        ? new CutIn(cutRange)
        : roll < cut + weave
          ? new Weave(wait, this.random)
          : new Cruise();

    const colors = PAINTS.filter((paint) => paint !== this.playerPaint);
    const color = colors[index % colors.length] ?? '#fff';

    return new TrafficCar(z, x, speed, color, behavior);
  }
}
