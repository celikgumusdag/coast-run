import { beetle } from './beetle';
import { buggy } from './buggy';
import { cyber } from './cyber';
import { formula } from './formula';
import { muscle } from './muscle';
import { offroad } from './offroad';
import { patrol } from './patrol';
import { pickup } from './pickup';
import { supercar } from './supercar';
import { van } from './van';

/** The cars the player can pick, in the order the menu shows them. */
export const CARS = [
  muscle,
  formula,
  supercar,
  buggy,
  pickup,
  beetle,
  van,
  offroad,
  cyber,
  patrol,
] as const;

export type CarId = (typeof CARS)[number]['id'];
export type Car = (typeof CARS)[number];

export const findCar = (id: string | null): Car => CARS.find((car) => car.id === id) ?? CARS[0];
