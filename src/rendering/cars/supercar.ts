import { box, ellipse, poly } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, GL, wheels } from './parts';

export const supercar = {
  id: 'supercar',
  name: 'Sports car',
  traffic: '#ff7a1a',
  draw(g, L) {
    wheels(g, 70, 42, 42);
    poly(g, '#c75f00', -116, -30, -108, -72, 108, -72, 116, -30);
    poly(g, '#ff7b00', -108, -72, -80, -96, 80, -96, 108, -72);
    poly(g, '#ff9a3d', -66, -96, -34, -124, 34, -124, 66, -96);
    poly(g, GL, -52, -98, -29, -118, 29, -118, 52, -98);
    box(g, DK, -92, -64, 184, 20);
    box(g, L, -86, -59, 172, 7);
    box(g, DK, -60, -38, 120, 14);
    ellipse(g, '#777', -16, -31, 8, 6);
    ellipse(g, '#777', 16, -31, 8, 6);
  },
} as const satisfies CarModel;
