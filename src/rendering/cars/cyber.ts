import { box, poly } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, GL, wheels } from './parts';

export const cyber = {
  id: 'cyber',
  name: 'Cyber wedge',
  traffic: '#b8c0cc',
  draw(g, L) {
    wheels(g, 66, 42, 48);
    poly(g, '#8d96a5', -108, -34, -102, -92, 102, -92, 108, -34);
    poly(g, '#b8c0cc', -102, -92, 0, -160, 102, -92);
    poly(g, GL, -62, -101, 0, -143, 62, -101);
    box(g, L, -98, -84, 196, 8);
    box(g, DK, -108, -44, 216, 12);
    g.shadowColor = '#4cf';
    g.shadowBlur = 14;
    box(g, '#4cf', -80, -28, 160, 5);
    g.shadowBlur = 0;
  },
} as const satisfies CarModel;
