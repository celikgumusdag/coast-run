import { box, ellipse, poly } from '../canvas';
import type { CarModel } from './CarModel';
import { GL, lamps, wheels } from './parts';

export const muscle = {
  id: 'muscle',
  name: 'Muscle car',
  traffic: '#e3132c',
  draw(g, L) {
    wheels(g, 62, 40, 50);
    box(g, '#a82530', -108, -78, 216, 44);
    box(g, '#e63946', -100, -104, 200, 40);
    poly(g, '#f05560', -70, -104, -48, -150, 48, -150, 70, -104);
    poly(g, GL, -58, -108, -41, -142, 41, -142, 58, -108);
    box(g, '#fff6e9', -26, -104, 14, 40);
    box(g, '#fff6e9', 12, -104, 14, 40);
    lamps(g, L, 42, -92, 48, 18);
    ellipse(g, '#999', -60, -28, 11, 11);
    ellipse(g, '#999', 60, -28, 11, 11);
  },
} as const satisfies CarModel;
