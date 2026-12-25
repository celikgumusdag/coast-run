import { box, poly } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, GL, lamps, wheels } from './parts';

export const pickup = {
  id: 'pickup',
  name: 'Pickup truck',
  traffic: '#2a9d8f',
  draw(g, L) {
    wheels(g, 60, 42, 54);
    box(g, DK, -104, -48, 208, 12);
    box(g, '#2a9d8f', -100, -104, 200, 60);
    box(g, '#1f766c', -84, -96, 168, 40);
    box(g, DK, -104, -112, 208, 10);
    poly(g, '#35b6a7', -74, -112, -64, -166, 64, -166, 74, -112);
    box(g, GL, -55, -156, 110, 34);
    lamps(g, L, 86, -96, 13, 42);
    box(g, '#fff6e9', -30, -84, 60, 12);
    box(g, '#bbb', -70, -44, 140, 10);
  },
} as const satisfies CarModel;
