import type { RaceResult } from '../ui/MenuScreen';
import type { EventBus } from './EventBus';

export interface GameEvents {
  raceStarted: { touch: boolean };
  /** `unsaved`: dollars that are lost when the race is left here. */
  paused: { unsaved: number };
  resumed: { touch: boolean };
  returnedHome: undefined;
  crashed: undefined;
  coinTaken: undefined;
  /** A drift or a close pass; `combo` counts those shortly after each other. */
  feat: { combo: number };
  /** Whether the touch buttons should be out of sight; sent every frame. */
  padInvisible: boolean;
  raceEnded: RaceResult;
}

export type GameBus = EventBus<GameEvents>;
