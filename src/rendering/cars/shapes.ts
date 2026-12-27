import {
  type BufferGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { CarId } from '.';
import type { CarBuilder, Section } from './CarBuilder';

export interface Look {
  paint: string;
  build(car: CarBuilder): CarBuilder;
  /** Shader code that paints the bodywork: `p` is the place on the car, `n` faces outwards. */
  body?: string;
  /** Where the cabin has windows. */
  windows?: Windows;
  /** Blue light under the car. */
  underglow?: boolean;
  siren?: boolean;
}

interface Windows {
  low: number;
  high: number;
  /** The painted roof, from front to back. */
  roof: readonly [number, number];
  side: readonly [number, number];
  pillars?: readonly number[];
}

/** `glass` becomes true where the cabin is a window. */
export function windowsCode({ low, high, roof, side, pillars = [] }: Windows): string {
  const f = (v: number) => v.toFixed(3);
  const posts = pillars.map((z) => ` && abs(p.z - ${f(z)}) > .035`).join('');
  return `
    float across = abs(n.x);
    bool top = p.z > ${f(roof[0])} && p.z < ${f(roof[1])} && n.y > .72;
    bool corner = across > .5 && across <= .68;
    bool sidePaint = across > .68 && !(p.y > ${f(low)} && p.y < ${f(high)} && p.z > ${f(side[0])} && p.z < ${f(side[1])}${posts});
    glass = !top && !corner && !sidePaint && p.y > ${f(low - 0.04)};`;
}

const SEAMS = `
  float side = step(.6, abs(n.x)) * step(.36, p.y);
  float seam = side * (1. - smoothstep(.006, .014, min(abs(p.z + .62), abs(p.z - .62))));
  diffuseColor.rgb *= 1. - .85 * seam;`;
const STRIPES =
  'if (n.y > .25 && abs(p.x) > .1 && abs(p.x) < .36) diffuseColor.rgb = vec3(.93, .87, .8);';

const CREAM = '#f7ead6';
const DARK = '#141218';
const CHROME = '#e6e8ee';
const AMBER = '#ff7a18';

const COUPE: readonly Section[] = [
  [-2.3, 0.72, 0.42, 0.62],
  [-2.24, 0.86, 0.34, 0.7],
  [-2.0, 0.97, 0.28, 0.8],
  [-1.4, 1.04, 0.26, 0.9],
  [-0.7, 1.0, 0.25, 0.95],
  [0.1, 0.98, 0.25, 0.98],
  [0.8, 1.03, 0.25, 1.03],
  [1.4, 1.1, 0.26, 1.08],
  [1.95, 1.07, 0.3, 1.09],
  [2.16, 1.02, 0.35, 1.06],
  [2.24, 0.95, 0.42, 0.98],
];
const FASTBACK: readonly Section[] = [
  [-0.95, 0.74, 0.86, 0.94],
  [-0.75, 0.82, 0.86, 1.04],
  [-0.3, 0.86, 0.86, 1.28],
  [0.05, 0.86, 0.86, 1.41],
  [0.45, 0.86, 0.86, 1.45],
  [0.85, 0.86, 0.86, 1.4],
  [1.3, 0.85, 0.86, 1.23],
  [1.75, 0.82, 0.86, 1.06],
  [1.85, 0.74, 0.86, 0.98],
];

/** Mirrors, sills, rear panel, number plate and diffuser that the two coupés share. */
function coupe(car: CarBuilder): CarBuilder {
  car
    .body(COUPE)
    .axle(-1.36, 0.88, 0.43, 0.31)
    .axle(1.4, 0.94, 0.43, 0.31)
    .box([1.2, 0.5, 4], [0, 0.55, 0])
    .pair([0.26, 0.15, 0.2], [1.05, 1.08, -0.42], 'paint', '#fff')
    .pair([0.05, 0.1, 2], [1, 0.33, 0.03])
    .box([1.92, 0.2, 0.1], [0, 0.84, 2.215])
    .box([1.7, 0.2, 0.14], [0, 0.4, 2.17])
    .box([0.52, 0.23, 0.03], [0, 0.62, 2.245])
    .box([0.46, 0.17, 0.02], [0, 0.62, 2.262], 'matte', '#ffc83a')
    .lamp([0.3, 0.1, 0.05], [0.66, 0.6, -2.22], '#fff2cf')
    .exhaust(0.5, 0.38, 2.3)
    .exhaust(0.68, 0.38, 2.3);
  for (let i = -3; i <= 3; i++) car.box([0.025, 0.16, 0.22], [i * 0.11, 0.35, 2.2]);
  return car;
}

export const LOOKS: Readonly<Record<CarId, Look>> = {
  muscle: {
    paint: '#c50d1a',
    body: STRIPES + SEAMS,
    windows: { low: 1.03, high: 1.33, roof: [0.02, 0.84], side: [-0.52, 1.02], pillars: [0.5] },
    build: (car) =>
      coupe(car)
        .cabin(FASTBACK)
        .lamp([0.155, 0.13, 0.05], [0.44, 0.84, 2.275])
        .lamp([0.155, 0.13, 0.05], [0.62, 0.84, 2.266])
        .lamp([0.155, 0.13, 0.05], [0.8, 0.84, 2.257], AMBER)
        .pair([0.07, 0.13, 0.14], [0.62, 1.13, 1.98])
        .pair([0.05, 0.07, 0.34], [0.98, 1.215, 2.04], 'paint', '#fff')
        .box([1.98, 0.045, 0.34], [0, 1.205, 2.04], 'paint', '#fff'),
  },

  formula: {
    paint: '#1a5cf0',
    body: 'if (abs(p.x) < .09 && n.y > .3 && p.z < -.7) diffuseColor.rgb = vec3(1., .72, .05);',
    build: (car) => {
      car
        .axle(-1.62, 0.86, 0.4, 0.34, 7)
        .axle(1.5, 0.88, 0.42, 0.42, 7)
        .body(
          [
            [-2.7, 0.1, 0.32, 0.42],
            [-2.2, 0.17, 0.26, 0.5],
            [-1.2, 0.28, 0.2, 0.64],
            [-0.4, 0.36, 0.2, 0.7],
            [0.4, 0.36, 0.2, 0.74],
            [1.2, 0.26, 0.2, 0.7],
            [2.1, 0.13, 0.26, 0.5],
          ],
          4,
          0,
        )
        .pod(
          [
            [0.28, 0.1, 0.6, 0.98],
            [0.5, 0.14, 0.6, 1.08],
            [1.0, 0.1, 0.6, 0.98],
            [1.9, 0.04, 0.5, 0.66],
          ],
          0,
          '#fff',
          3,
        )
        .box([2.0, 0.04, 0.42], [0, 0.18, -2.62], 'paint', '#fff')
        .pair([0.04, 0.22, 0.5], [1, 0.26, -2.6], 'paint', '#ffc21a')
        .box([1.7, 0.04, 3.2], [0, 0.17, 0.2])
        .box([1.7, 0.05, 0.34], [0, 1.02, 2.2], 'paint', '#fff')
        .box([1.7, 0.05, 0.26], [0, 0.84, 2.12], 'paint', '#ffc21a')
        .pair([0.04, 0.52, 0.5], [0.86, 0.82, 2.18], 'paint', '#fff')
        .pair([0.05, 0.45, 0.16], [0.12, 0.62, 2.12])
        .box([1.2, 0.18, 0.2], [0, 0.28, 2.1])
        .part(new SphereGeometry(0.17, 14, 10).translate(0, 0.86, -0.02), 'paint', '#ffd45a')
        .box([0.2, 0.08, 0.1], [0, 0.88, -0.14])
        .part(
          new TorusGeometry(0.3, 0.035, 6, 20, Math.PI)
            .rotateX(-Math.PI / 2)
            .scale(1, 1, 1.4)
            .translate(0, 0.96, 0.18),
          'matte',
          DARK,
        )
        .tube([0, 0.96, -0.24], [0, 0.7, -0.5], 0.035, 'matte', DARK)
        .lamp([0.16, 0.14, 0.04], [0, 0.42, 2.2], '#ff1420', false);
      for (const side of [-1, 1]) {
        car.pod(
          [
            [-0.5, 0.18, 0.2, 0.5],
            [-0.2, 0.26, 0.2, 0.62],
            [0.6, 0.22, 0.2, 0.56],
            [1.3, 0.1, 0.2, 0.36],
          ],
          side * 0.52,
        );
        for (const [z, near] of [
          [-1.62, 0.2],
          [1.5, 0.18],
        ] as const) {
          for (const dz of [-0.3, 0.3]) {
            for (const y of [0.32, 0.5]) {
              car.tube([side * near, y, z + dz], [side * 0.8, 0.41, z], 0.022, 'matte', DARK);
            }
          }
        }
      }
      return car;
    },
  },

  supercar: {
    paint: '#f06a08',
    body: SEAMS,
    windows: { low: 0.86, high: 1.09, roof: [-0.15, 0.7], side: [-0.62, 0.72] },
    build: (car) => {
      car
        .body(
          [
            [-2.28, 0.7, 0.3, 0.44],
            [-2.14, 0.92, 0.22, 0.54],
            [-1.45, 1.06, 0.2, 0.75],
            [-0.6, 1.0, 0.2, 0.77],
            [0.2, 1.0, 0.2, 0.85],
            [0.9, 1.08, 0.2, 0.95],
            [1.5, 1.14, 0.22, 0.99],
            [2.05, 1.1, 0.32, 0.97],
            [2.2, 1.02, 0.42, 0.9],
          ],
          5,
          0.2,
          0.6,
        )
        .cabin(
          [
            [-1.15, 0.68, 0.6, 0.7],
            [-0.7, 0.8, 0.6, 0.92],
            [-0.1, 0.84, 0.6, 1.15],
            [0.4, 0.84, 0.6, 1.18],
            [1.0, 0.78, 0.7, 1.09],
            [1.7, 0.66, 0.8, 0.98],
          ],
          4.2,
          0.5,
          0.8,
        )
        .axle(-1.4, 0.9, 0.42, 0.32, 10)
        .axle(1.42, 0.96, 0.44, 0.38, 10)
        .box([1.2, 0.4, 4], [0, 0.48, 0])
        .pair([0.26, 0.12, 0.18], [1.04, 0.95, -0.55], 'paint', '#fff')
        .pair([0.06, 0.24, 0.6], [1.03, 0.62, 0.72])
        .box([1.94, 0.22, 0.1], [0, 0.76, 2.17])
        .lamp([1.8, 0.05, 0.05], [0, 0.8, 2.225], '#ff1420', false)
        .lamp([0.34, 0.05, 0.05], [0.72, 0.7, 2.225], AMBER)
        .lamp([0.34, 0.06, 0.05], [0.72, 0.52, -2.14], '#fff2cf')
        .box([1.7, 0.24, 0.16], [0, 0.38, 2.14])
        .exhaust(0.14, 0.56, 2.24, 0.075)
        .box([2.0, 0.05, 0.36], [0, 1.24, 2.0], 'paint', '#fff')
        .pair([0.05, 0.28, 0.2], [0.55, 1.1, 1.98])
        .pair([0.04, 0.16, 0.4], [1, 1.24, 2.0]);
      for (let i = -4; i <= 4; i++) car.box([0.025, 0.2, 0.3], [i * 0.17, 0.32, 2.15]);
      for (let i = 0; i < 4; i++) car.box([1.0, 0.03, 0.12], [0, 1.115 - i * 0.035, 1.0 + i * 0.2]);
      return car;
    },
  },

  buggy: {
    paint: '#f5b700',
    body: 'if (p.y < .56) diffuseColor.rgb *= .25;',
    build: (car) => {
      car
        .axle(-1.42, 0.92, 0.46, 0.34, 6)
        .axle(1.32, 0.94, 0.54, 0.46, 6)
        .body(
          [
            [-1.95, 0.3, 0.5, 0.68],
            [-1.6, 0.46, 0.42, 0.84],
            [-0.9, 0.62, 0.38, 0.94],
            [0, 0.68, 0.38, 0.86],
            [0.9, 0.66, 0.4, 0.88],
            [1.5, 0.5, 0.5, 0.9],
            [1.66, 0.4, 0.55, 0.84],
          ],
          3.6,
          0,
        )
        .box([1.1, 0.12, 1.3], [0, 0.88, 0.3])
        .box([0.44, 0.62, 0.14], [0.3, 1.1, 0.72], 'matte', '#33303c')
        .box([0.44, 0.62, 0.14], [-0.3, 1.1, 0.72], 'matte', '#33303c')
        .box([0.9, 0.36, 0.5], [0, 0.98, 1.5], 'metal', '#9a9ca8')
        .box([1.36, 0.05, 1.0], [0, 1.88, 0.4], 'paint', '#fff')
        .lamp([0.2, 0.13, 0.06], [0.5, 0.86, 1.72])
        .lamp([0.2, 0.2, 0.06], [0.3, 0.78, -1.86], '#fff2cf')
        .exhaust(0.18, 1.2, 1.85, 0.06);
      for (const side of [-0.66, 0.66]) {
        car
          .tube([side, 0.85, -0.75], [side, 1.86, -0.1])
          .tube([side, 1.86, -0.1], [side, 1.86, 0.9])
          .tube([side, 1.86, 0.9], [side * 0.8, 0.9, 1.6])
          .tube([side, 0.85, 0.85], [side, 1.86, 0.9])
          .tube([side * 0.5, 0.6, -1.42], [side * 1.3, 0.46, -1.42], 0.035, 'matte', DARK)
          .tube([side * 0.5, 0.65, 1.32], [side * 1.3, 0.54, 1.32], 0.045, 'matte', DARK)
          .pair([0.42, 0.05, 0.8], [0.94, 0.98, -1.42], 'paint', '#fff');
      }
      car.tube([-0.66, 1.86, -0.1], [0.66, 1.86, -0.1]).tube([-0.66, 1.86, 0.9], [0.66, 1.86, 0.9]);
      for (const x of [-0.42, 0, 0.42]) {
        car
          .box([0.22, 0.2, 0.12], [x, 1.98, -0.02])
          .lamp([0.17, 0.15, 0.03], [x, 1.98, -0.09], '#fff2cf', false);
      }
      return car;
    },
  },

  pickup: {
    paint: '#1f9a8c',
    body: `${SEAMS} if (p.z > 1. && abs(n.x) > .6 && p.y > .82 && p.y < .87) diffuseColor.rgb *= .5;`,
    windows: { low: 1.3, high: 1.78, roof: [-0.75, 0.42], side: [-0.86, 0.4] },
    build: (car) => {
      car
        .body(
          [
            [-2.55, 0.86, 0.56, 0.96],
            [-2.42, 0.99, 0.46, 1.1],
            [-1.6, 1.04, 0.42, 1.18],
            [0, 1.04, 0.42, 1.2],
            [2.3, 1.04, 0.42, 1.2],
            [2.44, 1.01, 0.46, 1.18],
          ],
          9,
          0.05,
        )
        .cabin(
          [
            [-1.4, 0.84, 1.1, 1.2],
            [-1.15, 0.92, 1.1, 1.44],
            [-0.8, 0.94, 1.1, 1.86],
            [0, 0.94, 1.1, 1.92],
            [0.48, 0.93, 1.1, 1.88],
            [0.58, 0.88, 1.1, 1.72],
          ],
          7,
          0.16,
          1.2,
        )
        .axle(-1.55, 0.88, 0.48, 0.32, 6)
        .axle(1.45, 0.88, 0.48, 0.32, 6)
        .box([1.3, 0.5, 4.2], [0, 0.66, 0])
        .box([1.74, 0.03, 1.66], [0, 1.2, 1.48])
        .pair([0.09, 0.07, 1.8], [0.96, 1.23, 1.48])
        .box([2, 0.07, 0.08], [0, 1.22, 2.4])
        .box([1.5, 0.44, 0.03], [0, 0.94, 2.46], 'paint', '#d8f0ec')
        .box([0.36, 0.07, 0.03], [0, 1.08, 2.485])
        .box([2.1, 0.2, 0.18], [0, 0.52, 2.5], 'metal', CHROME)
        .box([2.1, 0.22, 0.16], [0, 0.56, -2.56], 'metal', CHROME)
        .box([0.5, 0.16, 0.02], [0, 0.66, 2.6], 'matte', '#ffc83a')
        .lamp([0.14, 0.42, 0.05], [0.94, 0.94, 2.46])
        .lamp([0.26, 0.2, 0.05], [0.74, 0.86, -2.52], '#fff2cf')
        .pair([0.22, 0.24, 0.12], [1.12, 1.4, -0.98])
        .tube([-0.8, 1.24, 0.72], [-0.8, 1.98, 0.72], 0.045)
        .tube([0.8, 1.24, 0.72], [0.8, 1.98, 0.72], 0.045)
        .tube([-0.8, 1.98, 0.72], [0.8, 1.98, 0.72], 0.045);
      for (let i = -3; i <= 3; i++)
        car.box([0.05, 0.04, 1.6], [i * 0.24, 1.225, 1.48], 'matte', '#2a2730');
      return car;
    },
  },

  beetle: {
    paint: '#6fbfe0',
    body: 'if (p.z > 1. && abs(p.x) < .34 && n.y > .1 && p.y > .78 && fract(p.z * 9.) < .35) diffuseColor.rgb *= .3;',
    windows: { low: 1.04, high: 1.36, roof: [-0.28, 0.72], side: [-0.5, 0.86], pillars: [0.14] },
    build: (car) => {
      car
        .body(
          [
            [-1.95, 0.32, 0.46, 0.66],
            [-1.7, 0.58, 0.36, 0.86],
            [-1.0, 0.74, 0.3, 1.0],
            [0, 0.8, 0.3, 1.04],
            [0.9, 0.76, 0.3, 1.04],
            [1.55, 0.6, 0.35, 0.9],
            [1.95, 0.32, 0.46, 0.64],
          ],
          2.8,
          0,
        )
        .cabin(
          [
            [-0.98, 0.5, 0.8, 0.94],
            [-0.6, 0.68, 0.8, 1.26],
            [0, 0.73, 0.8, 1.5],
            [0.55, 0.7, 0.8, 1.44],
            [1.1, 0.56, 0.8, 1.16],
            [1.5, 0.36, 0.8, 0.9],
          ],
          3,
          0.3,
          0.95,
        )
        .axle(-1.28, 0.8, 0.4, 0.24, 9)
        .axle(1.28, 0.8, 0.4, 0.24, 9)
        .box([1, 0.36, 3], [0, 0.5, 0])
        .pair([0.26, 0.06, 1.5], [0.86, 0.34, 0], 'matte', '#2a2730')
        .box([1.6, 0.1, 0.1], [0, 0.46, 2.08], 'metal', CHROME)
        .box([1.6, 0.1, 0.1], [0, 0.46, -2.08], 'metal', CHROME)
        .box([0.4, 0.15, 0.03], [0, 0.66, 1.98], 'matte', '#ffc83a')
        .lamp([0.14, 0.24, 0.1], [0.8, 0.68, 1.7])
        .lamp([0.24, 0.24, 0.08], [0.72, 0.72, -1.8], '#fff2cf')
        .exhaust(0.26, 0.32, 2.1, 0.045);
      for (const x of [-0.82, 0.82]) {
        for (const z of [-1.28, 1.28]) {
          const wing = new SphereGeometry(1, 20, 14).scale(0.26, 0.42, 0.64).translate(x, 0.46, z);
          car.part(wing, 'body', '#fff');
        }
      }
      return car;
    },
  },

  van: {
    paint: '#f08a3c',
    windows: {
      low: 1.3,
      high: 1.8,
      roof: [-1.9, 2.02],
      side: [-1.75, 1.85],
      pillars: [-0.9, 0.05, 1],
    },
    build: (car) => {
      car
        .cabin(
          [
            [-2.16, 0.74, 0.46, 1.36],
            [-2.08, 0.92, 0.36, 1.66],
            [-1.8, 0.99, 0.32, 1.98],
            [-0.8, 1.0, 0.32, 2.08],
            [1.6, 1.0, 0.32, 2.06],
            [2.06, 0.96, 0.34, 1.98],
            [2.16, 0.88, 0.42, 1.84],
          ],
          6,
          0.1,
          1.1,
        )
        .axle(-1.35, 0.84, 0.41, 0.28, 8)
        .axle(1.35, 0.84, 0.41, 0.28, 8)
        .box([1.2, 0.5, 3.8], [0, 0.6, 0])
        .box([2.0, 0.15, 0.14], [0, 0.44, 2.18], 'metal', CHROME)
        .box([2.0, 0.15, 0.14], [0, 0.44, -2.2], 'metal', CHROME)
        .box([0.46, 0.17, 0.03], [0, 0.72, 2.18], 'matte', '#ffc83a')
        .box([0.34, 0.05, 0.05], [0, 1.02, 2.18], 'metal', CHROME)
        .lamp([0.13, 0.3, 0.05], [0.83, 0.82, 2.15])
        .lamp([0.24, 0.24, 0.06], [0.62, 0.86, -2.12], '#fff2cf')
        .pair([0.06, 0.24, 0.16], [1.1, 1.42, -1.7]);
      for (const z of [-0.9, 0.9]) car.tube([-0.8, 2.16, z], [0.8, 2.16, z], 0.035);
      for (const [x, color, tail] of [
        [-0.36, '#e63946', 0],
        [0.36, '#2f7df6', 0.15],
      ] as const) {
        const board = new SphereGeometry(1, 20, 10).scale(0.3, 0.05, 1.65).translate(x, 2.24, tail);
        car.part(board, 'paint', color).box([0.05, 0.02, 2.9], [x, 2.292, tail], 'matte', CREAM);
      }
      return car;
    },
  },

  offroad: {
    paint: '#55803a',
    body: `${SEAMS} if (abs(p.y - .98) < .025 && abs(n.x) > .6) diffuseColor.rgb *= .45;`,
    windows: {
      low: 1.34,
      high: 1.76,
      roof: [-0.68, 1.95],
      side: [-0.66, 1.9],
      pillars: [0.06, 0.95],
    },
    build: (car) => {
      car
        .body(
          [
            [-2.2, 0.82, 0.6, 1.08],
            [-2.1, 0.94, 0.56, 1.2],
            [-1.2, 0.97, 0.54, 1.26],
            [2.0, 0.97, 0.54, 1.28],
            [2.1, 0.94, 0.58, 1.24],
          ],
          10,
          0,
        )
        .cabin(
          [
            [-0.98, 0.86, 1.16, 1.3],
            [-0.8, 0.92, 1.16, 1.84],
            [0, 0.93, 1.16, 1.96],
            [1.9, 0.93, 1.16, 1.96],
            [2.06, 0.9, 1.16, 1.9],
          ],
          11,
          0.08,
          1.2,
        )
        .axle(-1.34, 0.9, 0.5, 0.36, 6)
        .axle(1.34, 0.9, 0.5, 0.36, 6)
        .box([1.2, 0.4, 3.8], [0, 0.76, 0])
        .box([2.0, 0.18, 0.2], [0, 0.6, 2.18])
        .box([2.0, 0.18, 0.2], [0, 0.6, -2.26])
        .pair([0.12, 0.06, 1.9], [1.02, 0.52, 0], 'metal', '#8a8c98')
        .lamp([0.12, 0.26, 0.05], [0.84, 0.94, 2.12])
        .lamp([0.24, 0.24, 0.05], [0.66, 0.96, -2.2], '#fff2cf')
        .pair([0.2, 0.26, 0.1], [1.06, 1.42, -0.72])
        .tube([1.0, 1.1, -1.0], [1.0, 2.1, -0.72], 0.05, 'matte', DARK);
      for (const z of [-0.5, 0.3, 1.1, 1.85]) car.box([1.7, 0.05, 0.06], [0, 2.06, z]);
      car.pair([0.05, 0.09, 2.5], [0.84, 2.08, 0.68]);
      car.box([0.8, 0.26, 0.9], [-0.2, 2.2, 1.0], 'matte', '#8a5a34');
      const spare = new TorusGeometry(0.33, 0.13, 10, 28).translate(0, 1.06, 2.24);
      car.part(spare, 'matte', '#1c1a20');
      car.part(
        new SphereGeometry(0.25, 16, 8).scale(1, 1, 0.25).translate(0, 1.06, 2.26),
        'metal',
        '#c9ccd8',
      );
      for (const x of [-0.45, 0, 0.45])
        car.lamp([0.18, 0.12, 0.05], [x, 2.08, -0.78], '#fff2cf', false);
      return car;
    },
  },

  cyber: {
    paint: '#b9c0cc',
    underglow: true,
    windows: { low: 1.24, high: 1.62, roof: [0.1, 10], side: [-1.2, 1.5], pillars: [0.12] },
    build: (car) =>
      car
        .part(wedge(), 'cabin', '#fff')
        .axle(-1.5, 0.92, 0.47, 0.32, 4)
        .axle(1.5, 0.92, 0.47, 0.32, 4)
        .box([1.2, 0.5, 4.2], [0, 0.6, 0])
        .box([1.05, 0.03, 0.95], [0, 1.6, 0.72], 'matte', '#15131c', [0.266, 0, 0])
        .box([1.15, 0.03, 0.04], [0, 1.44, 1.32], 'matte', '#15131c', [0.266, 0, 0])
        .box([1.25, 0.03, 0.04], [0, 1.39, 1.5], 'matte', '#15131c', [0.266, 0, 0])
        .box([1.35, 0.03, 0.04], [0, 1.34, 1.68], 'matte', '#15131c', [0.266, 0, 0])
        .box([2.04, 0.2, 0.16], [0, 0.46, 2.36])
        .box([1.9, 0.12, 0.05], [0, 1.0, 2.42])
        .lamp([1.86, 0.045, 0.05], [0, 1.02, 2.44], '#ff1420', false)
        .lamp([1.7, 0.035, 0.05], [0, 0.82, -2.42], '#e8f6ff', false)
        .lamp([1.5, 0.03, 0.05], [0, 0.4, 2.45], '#35c8ff', false),
  },

  patrol: {
    paint: '#16161f',
    siren: true,
    body: `if (p.z > -.62 && p.z < .62 && abs(n.x) > .6 && p.y > .36) diffuseColor.rgb = vec3(.85, .83, .8);
      if (p.z > .62 && p.z < 1.9 && abs(n.x) > .6 && p.y > .84 && p.y < .9) diffuseColor.rgb = vec3(.1, .35, .95); ${SEAMS}`,
    windows: { low: 1.05, high: 1.4, roof: [-0.2, 0.86], side: [-0.62, 1.12], pillars: [0.3] },
    build: (car) =>
      coupe(car)
        .cabin([
          [-1.1, 0.74, 0.86, 0.94],
          [-0.86, 0.82, 0.86, 1.08],
          [-0.35, 0.86, 0.86, 1.4],
          [0.1, 0.87, 0.86, 1.52],
          [0.8, 0.87, 0.86, 1.5],
          [1.2, 0.85, 0.86, 1.32],
          [1.6, 0.8, 0.86, 1.08],
          [1.72, 0.74, 0.86, 0.98],
        ])
        .lamp([0.42, 0.12, 0.05], [0.68, 0.84, 2.265])
        .box([1.98, 0.05, 0.2], [0, 1.09, 2.12], 'paint', '#fff')
        .box([1.2, 0.05, 0.3], [0, 1.53, 0.3])
        .pair([0.5, 0.04, 0.05], [0.72, 0.5, -2.36], 'metal', CHROME),
  },
};

/** Flat steel plates, folded like paper. */
function wedge(): BufferGeometry {
  const outline = new Shape();
  for (const [z, y] of [
    [-2.4, 0.62],
    [-2.36, 0.86],
    [-0.12, 1.72],
    [0.16, 1.74],
    [2.36, 1.14],
    [2.42, 0.66],
    [2.2, 0.42],
    [-2.2, 0.42],
  ] as const) {
    outline.lineTo(z, y);
  }
  const plates = new ExtrudeGeometry(outline, { depth: 2.08, bevelEnabled: false, steps: 1 })
    .translate(0, 0, -1.04)
    .rotateY(-Math.PI / 2);
  const position = plates.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const lean = 1 - 0.22 * (position.getY(i) - 0.42);
    position.setX(i, position.getX(i) * lean);
  }
  plates.computeVertexNormals();
  return plates;
}

/** The two halves of a light bar, lit in turn. */
export const sirenLamp = (side: number): BufferGeometry =>
  new ConeGeometry(0.1, 0.52, 10).rotateZ((side * Math.PI) / 2).translate(side * 0.3, 1.63, 0.3);
