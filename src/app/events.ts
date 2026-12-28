import type { RaceResult } from '../ui/MenuScreen';
import type { EventBus } from './EventBus';

export interface GameEvents {
  raceStarted: { touch: boolean };
  paused: undefined;
  resumed: { touch: boolean };
  returnedHome: undefined;
  crashed: undefined;
  coinTaken: undefined;
  /** Whether the touch buttons should be out of sight; sent every frame. */
  padInvisible: boolean;
  raceEnded: RaceResult;
}

export type GameBus = EventBus<GameEvents>;
