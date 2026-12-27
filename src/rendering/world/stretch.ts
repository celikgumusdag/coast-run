import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  Vector3,
} from 'three';
import { MeshBuilder, place } from './mesh';
import { bush, cypress, flower, palm, pine, tuft } from './plants';
import { noise, seeded, smooth } from './random';
import { ROAD } from './units';

/** Length of one stretch of coast, and how many different ones there are. */
export const LENGTH = 50;
export const VARIANTS = 8;
/** The scenery starts over after this many metres. */
const LOOP = LENGTH * VARIANTS;

/** Where the walls beside the road are: the railing on the sea side, then the beach. */
const RAILING = -ROAD - 4.6;
const SHORE = -ROAD - 13;

export interface Stretch {
  road: BufferGeometry;
  land: BufferGeometry;
  /** Things made of wood, stone and paint. */
  solid: BufferGeometry;
  leaves: BufferGeometry;
  /** Lamps and lit windows. */
  lights: BufferGeometry;
  /** Where the street lamps hang, for their glow. */
  lamps: BufferGeometry;
}

/** Height of the land, `d` metres from the edge of the road. */
function hills(d: number, z: number): number {
  const layer = (scale: number, shift: number) => {
    const waves = Math.round(LOOP * scale);
    const y = (z / LOOP) * waves;
    return (
      noise(d * scale + shift, y, waves) * 0.6 +
      noise(d * scale * 2 + shift, y * 2, waves * 2) * 0.27 +
      noise(d * scale * 4 + shift, y * 4, waves * 4) * 0.13
    );
  };
  return (
    0.02 +
    smooth(4, 18, d) * (0.4 + layer(0.12, 0) * 0.9) +
    smooth(20, 120, d) * (6 + 34 * layer(0.015, 3)) +
    smooth(70, 180, d) * 20 * layer(0.01, 5)
  );
}

/** A band along the road; it has enough steps to follow a bend smoothly. */
function band(x0: number, x1: number, y0: number, y1: number, from: number, to: number) {
  const steps = Math.max(1, Math.round((to - from) / 2.5));
  const [position, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= steps; i++) {
    const z = from + ((to - from) * i) / steps;
    position.push(x0, y0, -z, x1, y1, -z);
    uv.push(0, z / 12.5, 1, z / 12.5);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const GRASS = ['#8fb456', '#c9bf62', '#5a8f50', '#a87c62'] as const;

/** The meadow, the hills behind it, and the beach on the other side. */
function land(start: number): BufferGeometry {
  const builder = new MeshBuilder();
  const columns = Array.from({ length: 40 }, (_, i) => 0.55 + 170 * (i / 39) ** 2.1);
  const rows = 14;
  const position: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const z = (LENGTH * j) / rows;
    columns.forEach((d, i) => {
      position.push(ROAD + d, hills(d, start + z), -z);
      if (j === rows || i === columns.length - 1) return;
      const k = j * columns.length + i;
      index.push(k, k + 1, k + columns.length, k + 1, k + columns.length + 1, k + columns.length);
    });
  }
  const meadow = new BufferGeometry();
  meadow.setAttribute('position', new Float32BufferAttribute(position, 3));
  meadow.setIndex(index);
  // Slopes come from the hills themselves, so two stretches meet without a crease.
  const normals: number[] = [];
  const n = new Vector3();
  for (let i = 0; i < position.length; i += 3) {
    const d = (position[i] as number) - ROAD;
    const z = start - (position[i + 2] as number);
    n.set(hills(d - 0.8, z) - hills(d + 0.8, z), 1.6, hills(d, z + 0.8) - hills(d, z - 0.8));
    normals.push(...n.normalize().toArray());
  }
  meadow.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  builder.add(meadow, '#ffffff');
  const ground = builder.build();

  const colors = ground.getAttribute('color');
  const [low, dry, deep, earth] = GRASS.map((c) => new Float32Array(rgb(c)));
  for (let i = 0; i < colors.count; i++) {
    const d = (position[i * 3] as number) - ROAD;
    const z = start - (position[i * 3 + 2] as number);
    const patch = noise(d * 0.06 + 9, z * 0.06, Math.round(LOOP * 0.06));
    const wood = noise(d * 0.03, z * 0.03, Math.round(LOOP * 0.03));
    const steep = 1 - (normals[i * 3 + 1] as number);
    const mix = [0, 1, 2].map((c) => {
      let v = low?.[c] ?? 0;
      v += ((dry?.[c] ?? 0) - v) * smooth(0.35, 0.65, patch);
      v += ((deep?.[c] ?? 0) - v) * smooth(0.5, 0.75, wood);
      v += ((earth?.[c] ?? 0) - v) * smooth(0.2, 0.4, steep);
      return v;
    });
    // A strip of sand between the kerb and the grass.
    const sand = 1 - smooth(1.5, 3, d);
    const [r, g, b] = mix.map((v, c) => v + ((SAND[c] ?? 0) - v) * sand);
    colors.setXYZ(i, r ?? 0, g ?? 0, b ?? 0);
  }

  const beach = new MeshBuilder()
    .add(band(RAILING - 0.6, -ROAD - 0.55, -0.03, 0, 0, LENGTH), '#e6b981')
    .add(band(SHORE, RAILING - 0.6, -0.95, -0.03, 0, LENGTH), '#e6b981')
    .add(band(SHORE - 1.4, SHORE + 0.5, -1.18, -0.9, 0, LENGTH), '#a4745a')
    .add(band(-ROAD - 1, ROAD + 1, -0.06, -0.06, 0, LENGTH), '#4a3a44')
    .build();
  return joined([ground, beach]);
}

function joined(parts: BufferGeometry[]): BufferGeometry {
  const all = { position: [] as number[], normal: [] as number[], color: [] as number[] };
  const index: number[] = [];
  let first = 0;
  for (const part of parts) {
    for (const name of ['position', 'normal', 'color'] as const) {
      for (const value of part.getAttribute(name).array) all[name].push(value);
    }
    for (const i of part.index?.array ?? []) index.push(first + i);
    first += part.getAttribute('position').count;
  }
  const geometry = new BufferGeometry();
  for (const name of ['position', 'normal', 'color'] as const) {
    geometry.setAttribute(name, new Float32BufferAttribute(all[name], 3));
  }
  return geometry.setIndex(index);
}

/** `#rrggbb` as the linear light the graphics card works with. */
function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  const linear = (shift: number) => (((n >> shift) & 255) / 255) ** 2.2;
  return [linear(16), linear(8), linear(0)];
}
const SAND = rgb('#e6b981');

const WHITE = '#fff1d8';
const POST = new BoxGeometry(0.3, 0.9, 0.3);
const RAIL = new BoxGeometry(0.09, 0.09, 2.5);
const LAMP_POST = new CylinderGeometry(0.08, 0.13, 5.4, 6);
const LAMP_ARM = new BoxGeometry(1.3, 0.1, 0.1);
const BULB = new SphereGeometry(0.22, 8, 6);
const ROCK = new DodecahedronGeometry(1, 0);
const WALLS = new BoxGeometry(1, 1, 1);
const ROOF = new CylinderGeometry(0.25, 0.86, 1.3, 4).rotateY(Math.PI / 4);
const WINDOW = new BoxGeometry(0.62, 0.95, 0.1);

/** Paint on the road, kerbs, railing, lamps and rocks. */
function roadside(solid: MeshBuilder, lights: MeshBuilder, random: () => number): number[] {
  for (const side of [-1, 1]) {
    const [a, b] = [side * (ROAD - 0.42), side * (ROAD - 0.26)];
    solid.add(band(Math.min(a, b), Math.max(a, b), 0.05, 0.05, 0, LENGTH), WHITE);
    for (let i = 0; i < LENGTH / 2.5; i++) {
      const [inner, outer] = [side * ROAD, side * (ROAD + 0.62)];
      const color = i % 2 ? '#f4e6d6' : '#c4202a';
      const kerb =
        side > 0
          ? band(inner, outer, 0.09, 0.03, i * 2.5, i * 2.5 + 2.5)
          : band(outer, inner, 0.03, 0.09, i * 2.5, i * 2.5 + 2.5);
      solid.add(kerb, color);
    }
  }
  for (let z = 0; z < LENGTH; z += 10) {
    for (const x of [-2.13, 2.13]) solid.add(band(x - 0.08, x + 0.08, 0.05, 0.05, z, z + 5), WHITE);
  }

  for (let z = 1.25; z < LENGTH; z += 2.5) {
    if (z % 5 === 1.25) solid.add(POST, '#f4e3cb', place(RAILING, 0.4, -z));
    for (const y of [0.42, 0.72]) solid.add(RAIL, '#f4e3cb', place(RAILING, y, -z));
  }

  const lamps: number[] = [];
  for (const z of [12, 37]) {
    const x = ROAD + 3.9;
    solid.add(LAMP_POST, '#3a2c46', place(x, 2.7, -z));
    solid.add(LAMP_ARM, '#3a2c46', place(x - 0.6, 5.35, -z));
    lights.add(BULB, '#ffc97a', place(x - 1.2, 5.2, -z));
    lamps.push(x - 1.2, 5.2, -z);
  }

  for (let i = 0; i < 26; i++) {
    const size = 0.2 + random() ** 2 * 1.2;
    const at = place(SHORE - 0.6 + random() * 3.4, -0.95, -random() * LENGTH, random() * 6, [
      size,
      size * 0.7,
      size * 1.2,
    ]);
    solid.add(ROCK, random() > 0.5 ? '#6a4a58' : '#5a3d4c', at);
  }
  return lamps;
}

function house(
  solid: MeshBuilder,
  lights: MeshBuilder,
  random: () => number,
  x: number,
  y: number,
  z: number,
): void {
  const [w, h, d] = [4 + random() * 3, 3.2 + Math.floor(random() * 2) * 2.4, 4 + random() * 2];
  const turn = -0.45 + (random() - 0.5) * 0.7;
  const base = place(x, y, z, turn);
  const at = (...where: Parameters<typeof place>) => place(...where).premultiply(base);
  const color = ['#fff0dc', '#ffdcc0', '#ffe8cf', '#f7c9b0'][Math.floor(random() * 4)] ?? '#fff';
  solid.add(WALLS, color, at(0, h / 2, 0, 0, [w, h + 1, d]));
  solid.add(ROOF, '#cf5f3f', at(0, h + 1.1, 0, 0, [w * 0.92, 1, d * 0.92]));
  const window = (where: ReturnType<typeof place>) => {
    if (random() > 0.45) lights.add(WINDOW, '#ffc266', where);
    else solid.add(WINDOW, '#3a6f86', where);
  };
  for (let floor = 0; floor < Math.round((h - 0.8) / 2.4); floor++) {
    for (let i = -w / 2 + 1; i < w / 2 - 0.4; i += 1.5) {
      window(at(i, 1.7 + floor * 2.4, d / 2 + 0.02));
    }
    for (let i = -d / 2 + 1; i < d / 2 - 0.4; i += 1.6) {
      window(at(-w / 2 - 0.02, 1.7 + floor * 2.4, i, Math.PI / 2));
    }
  }
}

/** Builds one of the stretches that the coast is put together from. */
export function buildStretch(variant: number): Stretch {
  const random = seeded(1009 + variant * 7919);
  const start = variant * LENGTH;
  const [solid, leaves, lights] = [new MeshBuilder(), new MeshBuilder(), new MeshBuilder()];
  const lamps = roadside(solid, lights, random);

  /** A spot on the slope, more often near the road than far from it. */
  const spot = (near: number, wide: number, power = 1.5) => {
    const d = near + random() ** power * wide;
    const z = random() * LENGTH;
    return { x: ROAD + d, y: hills(d, start + z), z: -z };
  };
  const times = (count: number, grow: () => void) => {
    for (let i = 0; i < count; i++) grow();
  };

  for (let z = 5 + (variant % 2) * 4; z < LENGTH; z += 14) {
    palm(leaves, solid, random, ROAD + 6.4 + random() * 2.6, -z, 0.95 + random() * 0.3, -0.7);
  }
  if (variant % 2) palm(leaves, solid, random, RAILING - 2.2, -30, 0.9, -0.8);

  times(900, () => {
    const { x, y, z } = spot(2.2, 24, 2.1);
    tuft(leaves, random, x, y, z);
  });
  const [bedX, bedZ] = [5 + random() * 6, 8 + random() * 30];
  times(110, () => {
    const d = bedX + (random() - 0.5) * 9;
    const z = Math.min(LENGTH, Math.max(0, bedZ + (random() - 0.5) * 20));
    flower(leaves, random, ROAD + Math.max(2.8, d), hills(Math.max(2.8, d), start + z), -z);
  });
  times(24, () => {
    const { x, y, z } = spot(9, 80, 1.3);
    bush(leaves, random, x, y - 0.1, z, false);
  });
  times(5, () => {
    const { x, y, z } = spot(8.5, 12, 1);
    bush(leaves, random, x, y - 0.1, z, true);
  });
  times(15, () => {
    const { x, y, z } = spot(24, 100, 1.1);
    cypress(leaves, random, x, y - 0.2, z);
  });
  times(8, () => {
    const { x, y, z } = spot(18, 90, 1.1);
    pine(leaves, solid, random, x, y - 0.1, z);
  });
  // Villages come and go.
  times([9, 11, 6, 1, 0, 3, 8, 5][variant % 8] ?? 0, () => {
    const { x, y, z } = spot(27, 56, 1);
    house(solid, lights, random, x, y - 0.8, z);
  });

  const glow = new BufferGeometry();
  glow.setAttribute('position', new Float32BufferAttribute(lamps, 3));
  return {
    road: band(-ROAD, ROAD, 0.02, 0.02, 0, LENGTH),
    land: land(start),
    solid: solid.build(),
    leaves: leaves.build(),
    lights: lights.build(),
    lamps: glow,
  };
}
