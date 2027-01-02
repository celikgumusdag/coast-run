import type { Coin } from '../entities/Coins';
import type { NosCan } from '../entities/NosCans';
import type { PlayerCar } from '../entities/PlayerCar';
import type { Track } from '../entities/Track';
import type { TrafficCar } from '../entities/traffic/TrafficCar';
import type { Car } from './cars';

/** Everything the renderer needs to know about the game; it only reads. */
export interface Scene {
  readonly player: PlayerCar<Car>;
  readonly track: Track;
  readonly traffic: {
    readonly cars: readonly TrafficCar[];
    readonly passed: readonly TrafficCar[];
  };
  readonly coins: { onRoad(from: number, to: number): readonly Coin[] };
  readonly cans: { onRoad(from: number, to: number): readonly NosCan[] };
  readonly racing: boolean;
  readonly paused: boolean;
  /** Race or pause: the progress map is shown. */
  readonly inRace: boolean;
  readonly touch: boolean;
  readonly elapsed: number;
  readonly flash: number;
  readonly penaltyAnim: number;
  readonly markerAnim: number;
  readonly cashPop: number;
  readonly cashAnim: number;
  readonly feat: string;
  readonly featAnim: number;
  readonly combo: { readonly count: number; readonly left: number };
  readonly nextMarker: number;
  readonly nextCheckpoint: number;
  readonly checkpointBonus: number;
  readonly finish: number;
}

export interface Viewport {
  width: number;
  height: number;
  /** Size of text and the progress map; 1 on phones and desktops. */
  scale: number;
}
