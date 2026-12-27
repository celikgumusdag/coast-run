import type { CarSpec } from '../../entities/PlayerCar';

/** The cars the player can pick, in the order the menu shows them. Their looks are in `shapes.ts`. */
export const CARS = [
  { id: 'muscle', name: 'Muscle car', traffic: '#e3132c' },
  { id: 'formula', name: 'Formula', traffic: '#2f6bff' },
  { id: 'supercar', name: 'Sports car', traffic: '#ff7a1a' },
  { id: 'buggy', name: 'Dune buggy', traffic: '#ffd23f' },
  { id: 'pickup', name: 'Pickup truck', traffic: '#2a9d8f' },
  { id: 'beetle', name: 'Retro beetle', traffic: '#8ecae6' },
  { id: 'van', name: 'Surf van', traffic: '#f4a261' },
  { id: 'offroad', name: 'Off-road 4x4', traffic: '#5a7d3c' },
  { id: 'cyber', name: 'Cyber wedge', traffic: '#b8c0cc' },
  { id: 'patrol', name: 'Night patrol', traffic: '#1b1b22' },
] as const satisfies readonly CarSpec[];

export type CarId = (typeof CARS)[number]['id'];
export type Car = (typeof CARS)[number];

export const findCar = (id: string | null): Car => CARS.find((car) => car.id === id) ?? CARS[0];
