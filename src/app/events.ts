import type { RaceResult } from '../ui/MenuScreen';
import type { EventBus } from './EventBus';

export interface GameEvents {
  /** A new race, or Toddler Mode carrying on from a lost one. */
  raceStarted: { toddler: boolean; touch: boolean };
  paused: undefined;
  resumed: { toddler: boolean; touch: boolean };
  returnedHome: undefined;
  crashed: undefined;
  coinTaken: undefined;
  /** Whether the touch buttons should be out of sight; sent every frame. */
  padInvisible: boolean;
  raceEnded: RaceResult;
  /** Whole seconds until Toddler Mode starts; 0 when not counting. */
  countdown: number;
}

export type GameBus = EventBus<GameEvents>;
