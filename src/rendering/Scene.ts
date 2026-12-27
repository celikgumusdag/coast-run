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
  readonly racing: boolean;
  readonly paused: boolean;
  /** Race or pause: the progress map is shown. */
  readonly inRace: boolean;
  readonly toddler: boolean;
  readonly touch: boolean;
  readonly braking: boolean;
  readonly elapsed: number;
  readonly flash: number;
  readonly penaltyAnim: number;
  readonly markerAnim: number;
  readonly nextMarker: number;
  readonly nextCheckpoint: number;
  readonly finish: number;
}

export interface Viewport {
  width: number;
  height: number;
  /** Width used for perspective; capped so wide screens don't stretch the road. */
  projectionWidth: number;
  /** Size of text and the progress map; 1 on phones and desktops. */
  scale: number;
}

/** A point of the road projected to the screen: centre x, y and half-width. */
export interface Point {
  x: number;
  y: number;
  w: number;
}
