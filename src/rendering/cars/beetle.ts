import { box, ellipse } from '../canvas';
import type { CarModel } from './CarModel';
import { GL, wheels } from './parts';

export const beetle = {
  id: 'beetle',
  name: 'Retro beetle',
  traffic: '#8ecae6',
  draw(g, L) {
    wheels(g, 56, 36, 46);
    ellipse(g, '#6ba6c2', -78, -54, 30, 30);
    ellipse(g, '#6ba6c2', 78, -54, 30, 30);
    ellipse(g, '#8ecae6', 0, -58, 80, 108, Math.PI, 0);
    box(g, '#8ecae6', -80, -60, 160, 24);
    ellipse(g, GL, 0, -112, 46, 34, Math.PI, 0);
    box(g, GL, -46, -113, 92, 8);
    for (let y = -92; y < -60; y += 9) box(g, '#6ba6c2', -30, y, 60, 4);
    ellipse(g, L, -76, -60, 9, 14);
    ellipse(g, L, 76, -60, 9, 14);
    box(g, '#ccc', -92, -42, 184, 9);
  },
} as const satisfies CarModel;
