import { box, ellipse } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, GL, lamps, wheels } from './parts';

export const offroad = {
  id: 'offroad',
  name: 'Off-road 4x4',
  traffic: '#5a7d3c',
  draw(g, L) {
    wheels(g, 66, 50, 66);
    box(g, DK, -100, -60, 200, 14);
    box(g, '#5a7d3c', -92, -148, 184, 90);
    box(g, '#48662f', -92, -92, 184, 8);
    box(g, GL, -74, -138, 148, 34);
    ellipse(g, DK, 0, -78, 36, 36);
    ellipse(g, '#999', 0, -78, 14, 14);
    lamps(g, L, 70, -92, 16, 30);
    box(g, DK, -84, -164, 168, 8);
    for (const x of [-70, -8, 54]) box(g, DK, x, -160, 16, 14);
  },
} as const satisfies CarModel;
