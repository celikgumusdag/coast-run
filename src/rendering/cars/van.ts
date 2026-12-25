import { box, ellipse } from '../canvas';
import type { CarModel } from './CarModel';
import { GL, lamps, wheels } from './parts';

export const van = {
  id: 'van',
  name: 'Surf van',
  traffic: '#f4a261',
  draw(g, L) {
    wheels(g, 52, 36, 42);
    box(g, '#f4a261', -90, -106, 180, 74);
    ellipse(g, '#fff6e9', 0, -140, 90, 40, Math.PI, 0);
    box(g, '#fff6e9', -90, -142, 180, 38);
    box(g, GL, -66, -148, 132, 36);
    box(g, '#fff6e955', -48, -146, 12, 32);
    box(g, '#fff6e9', -90, -84, 180, 8);
    lamps(g, L, 70, -70, 14, 26);
    box(g, '#ccc', -96, -40, 192, 10);
    box(g, '#e63946', -58, -194, 116, 9);
    box(g, '#1d6ff2', -48, -204, 96, 9);
  },
} as const satisfies CarModel;
