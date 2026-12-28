import type { CarId } from '.';

type Pen = CanvasRenderingContext2D;

/** The nitrous of one car: the jets from its pipes and the little pictures they leave behind. */
export interface Flame {
  readonly name: string;
  /** Hot middle and coloured edge. */
  readonly core: string;
  readonly edge: string;
  /** Where the jets come out, in metres. */
  readonly pipes: readonly number[];
  readonly y: number;
  readonly length: number;
  /** Draws one spark on a square of 64 around the middle. */
  readonly spark: (g: Pen) => void;
}

const dot = (color: string) => (g: Pen) => {
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 28);
  light.addColorStop(0, '#fff');
  light.addColorStop(0.35, color);
  light.addColorStop(1, 'transparent');
  g.fillStyle = light;
  g.fillRect(-32, -32, 64, 64);
};

const shape =
  (color: string, ...points: readonly [number, number][]) =>
  (g: Pen) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.fill();
  };

const star =
  (color: string, tips: number, inner = 0.42) =>
  (g: Pen) =>
    shape(
      color,
      ...Array.from({ length: tips * 2 }, (_, i): [number, number] => {
        const r = i % 2 ? 27 * inner : 27;
        const angle = (Math.PI * i) / tips - Math.PI / 2;
        return [Math.cos(angle) * r, Math.sin(angle) * r];
      }),
    )(g);

const heart = (g: Pen) => {
  g.fillStyle = '#ff5fa8';
  g.beginPath();
  g.moveTo(0, 24);
  g.bezierCurveTo(-38, -4, -20, -32, 0, -12);
  g.bezierCurveTo(20, -32, 38, -4, 0, 24);
  g.fill();
};

const bubble = (g: Pen) => {
  g.strokeStyle = '#8ff5ff';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(0, 0, 22, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(-8, -9, 5, 0, Math.PI * 2);
  g.fill();
};

const ring = (g: Pen) => {
  g.strokeStyle = '#c08bff';
  g.lineWidth = 8;
  g.beginPath();
  g.ellipse(0, 0, 25, 15, 0, 0, Math.PI * 2);
  g.stroke();
};

const leaf = (g: Pen) => {
  g.fillStyle = '#9dff5a';
  g.beginPath();
  g.moveTo(0, -27);
  g.quadraticCurveTo(26, 0, 0, 27);
  g.quadraticCurveTo(-26, 0, 0, -27);
  g.fill();
};

const bolt = shape('#5af2ff', [8, -30], [-16, 4], [-2, 4], [-8, 30], [16, -6], [2, -6]);

const lights = (g: Pen) => {
  g.fillStyle = '#ff3040';
  g.fillRect(-26, -10, 24, 20);
  g.fillStyle = '#3f7bff';
  g.fillRect(2, -10, 24, 20);
};

/** Every car burns in its own way. */
export const FLAMES: Readonly<Record<CarId, Flame>> = {
  muscle: {
    name: 'Fire',
    core: '#fff1a8',
    edge: '#ff5a14',
    pipes: [-0.62, 0.62],
    y: 0.38,
    length: 2.1,
    spark: dot('#ff8a1f'),
  },
  formula: {
    name: 'Shock rings',
    core: '#ffffff',
    edge: '#a45bff',
    pipes: [0],
    y: 0.55,
    length: 2.9,
    spark: ring,
  },
  supercar: {
    name: 'Blue jets',
    core: '#e8fbff',
    edge: '#1f8bff',
    pipes: [-0.5, 0.5],
    y: 0.42,
    length: 2.4,
    spark: dot('#3aa0ff'),
  },
  buggy: {
    name: 'Stars',
    core: '#fffbd0',
    edge: '#ffc21a',
    pipes: [0],
    y: 0.56,
    length: 1.8,
    spark: star('#ffe14d', 5),
  },
  pickup: {
    name: 'Mint sparks',
    core: '#eafff8',
    edge: '#19d9a4',
    pipes: [-0.8, 0.8],
    y: 0.45,
    length: 2,
    spark: star('#5dffd0', 4, 0.25),
  },
  beetle: {
    name: 'Hearts',
    core: '#fff0f7',
    edge: '#ff4f9d',
    pipes: [-0.26, 0.26],
    y: 0.32,
    length: 1.6,
    spark: heart,
  },
  van: {
    name: 'Bubbles',
    core: '#f0ffff',
    edge: '#28c8e8',
    pipes: [-0.5],
    y: 0.36,
    length: 1.7,
    spark: bubble,
  },
  offroad: {
    name: 'Jungle',
    core: '#f7ffd8',
    edge: '#62d62c',
    pipes: [0.7],
    y: 0.5,
    length: 1.9,
    spark: leaf,
  },
  cyber: {
    name: 'Lightning',
    core: '#ffffff',
    edge: '#19e6ff',
    pipes: [-0.75, 0, 0.75],
    y: 0.6,
    length: 2.2,
    spark: bolt,
  },
  patrol: {
    name: 'Red and blue',
    core: '#ffffff',
    edge: '#5a6bff',
    pipes: [-0.6, 0.6],
    y: 0.4,
    length: 2.6,
    spark: lights,
  },
};
