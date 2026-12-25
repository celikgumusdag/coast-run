import { box, ellipse, poly } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, GL, wheels } from './parts';

export const formula = {
  id: 'formula',
  name: 'Formula',
  traffic: '#2f6bff',
  draw(g, L) {
    wheels(g, 68, 48, 72);
    box(g, DK, -70, -40, 140, 8);
    poly(g, '#1d6ff2', -42, -22, -24, -92, 24, -92, 42, -22);
    ellipse(g, '#ffd23f', 0, -100, 20, 20);
    box(g, GL, -14, -106, 28, 9);
    box(g, DK, -6, -134, 12, 20);
    box(g, '#1552b8', -92, -142, 184, 18);
    box(g, DK, -92, -150, 12, 56);
    box(g, DK, 80, -150, 12, 56);
    box(g, L, -9, -46, 18, 14);
  },
} as const satisfies CarModel;
