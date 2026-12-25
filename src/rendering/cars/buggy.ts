import { box, ellipse } from '../canvas';
import type { CarModel } from './CarModel';
import { DK, lamps, wheels } from './parts';

export const buggy = {
  id: 'buggy',
  name: 'Dune buggy',
  traffic: '#ffd23f',
  draw(g, L) {
    wheels(g, 64, 52, 70);
    box(g, '#c99f18', -70, -76, 140, 36);
    box(g, '#ffd23f', -60, -96, 120, 26);
    g.strokeStyle = '#e8e8ee';
    g.lineWidth = 9;
    g.strokeRect(-48, -150, 96, 56);
    box(g, '#888', -30, -70, 60, 22);
    ellipse(g, DK, 0, -108, 27, 27);
    ellipse(g, '#383b54', 0, -108, 12, 12);
    lamps(g, L, 36, -92, 20, 13);
    for (const x of [-36, -6, 24]) ellipse(g, '#fff6a0', x + 6, -156, 8, 8);
  },
} as const satisfies CarModel;
