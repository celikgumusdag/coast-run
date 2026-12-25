import { box, poly } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, GL, lamps, wheels } from './parts';

export const patrol = {
  id: 'patrol',
  name: 'Night patrol',
  traffic: '#1b1b22',
  draw(g, L) {
    wheels(g, 60, 40, 48);
    box(g, '#20233a', -106, -82, 212, 48);
    box(g, '#fff6e9', -100, -106, 200, 32);
    poly(g, '#2d3150', -72, -106, -52, -150, 52, -150, 72, -106);
    poly(g, GL, -60, -110, -44, -142, 44, -142, 60, -110);
    box(g, DK, -46, -162, 92, 12);
    g.shadowBlur = 18;
    g.shadowColor = '#f33';
    box(g, '#ff3b3b', -42, -168, 38, 14);
    g.shadowColor = '#38f';
    box(g, '#3b82ff', 4, -168, 38, 14);
    g.shadowBlur = 0;
    lamps(g, L, 60, -96, 36, 15);
    box(g, '#20233a', -34, -66, 68, 16);
  },
} as const satisfies CarModel;
