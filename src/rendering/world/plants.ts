import {
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  QuadraticBezierCurve3,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type MeshBuilder, place, type Shade } from './mesh';

type Random = () => number;
const TAU = Math.PI * 2;

/** An uneven ball: the crown of a tree or a bush. */
function crown(radius: number, detail: number, uneven: number): BufferGeometry {
  const geometry = new IcosahedronGeometry(radius, detail);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const position = geometry.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).divideScalar(radius);
    const wave =
      Math.sin(v.x * 6) * Math.sin(v.y * 5 + 1) * Math.sin(v.z * 7 + 2) +
      0.35 * Math.sin(v.x * 17 + v.z * 13);
    v.multiplyScalar(radius * (1 + uneven * wave));
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const CYPRESS = crown(1, 2, 0.08).scale(1, 4.6, 1).translate(0, 4.3, 0);
const PINE_PUFF = crown(1.7, 1, 0.12).scale(1, 0.5, 1);
const PINE_TRUNK = new CylinderGeometry(0.14, 0.26, 6, 6, 1, true).translate(0, 3, 0);
const BUSH_PUFF = crown(0.7, 1, 0.12);

/** Leaves are darker towards the bottom, where less light gets through. */
const leafy =
  (from: number, to: number): Shade =>
  (_x, y) =>
    0.55 + 0.6 * Math.min(1, Math.max(0, (y - from) / (to - from)));

const choose = (random: Random, options: readonly string[]): string =>
  options[Math.floor(random() * options.length)] ?? '#fff';

export function cypress(to: MeshBuilder, random: Random, x: number, y: number, z: number): void {
  const color = choose(random, ['#3f8a52', '#357a4c', '#4c9654']);
  to.add(CYPRESS, color, place(x, y, z, random() * TAU, 0.6 + random() * 0.6), leafy(0, 7));
}

export function pine(
  leaves: MeshBuilder,
  wood: MeshBuilder,
  random: Random,
  x: number,
  y: number,
  z: number,
): void {
  const size = 0.7 + random() * 0.6;
  const color = choose(random, ['#3f7a40', '#578c44', '#4a8248']);
  wood.add(PINE_TRUNK, '#7a5038', place(x, y, z, 0, size));
  for (let i = 0; i < 6; i++) {
    const [dx, dz] = [Math.cos(i * 1.05) * 1.5, Math.sin(i * 1.05) * 1.5];
    const at = place(x + dx * size, y + (6.1 + random() * 0.6) * size, z + dz * size, i, size);
    leaves.add(PINE_PUFF, color, at, leafy(-0.7, 0.7));
  }
}

export function bush(
  to: MeshBuilder,
  random: Random,
  x: number,
  y: number,
  z: number,
  flowering: boolean,
): void {
  const colors = flowering
    ? ['#e0488f', '#f06aa6', '#c23a86']
    : ['#4f8a42', '#6a9c48', '#83a94c', '#3f7a48'];
  const color = choose(random, colors);
  const size = 0.6 + random() * 0.8;
  for (let i = 0; i < 4; i++) {
    const [dx, dz] = [Math.cos(i * 1.6) * 0.6 * size, Math.sin(i * 1.6) * 0.6 * size];
    const at = place(x + dx, y + (0.2 + random() * 0.25) * size, z + dz, i * 2, size);
    to.add(BUSH_PUFF, color, at, leafy(-0.5, 0.6));
  }
}

const TUFT = (() => {
  const position: number[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05 + 0.3;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const root = 0.05 + (i % 3) * 0.06;
    const tip = root + 0.12 + (i % 2) * 0.12;
    const wide = 0.035;
    position.push(
      cos * root - sin * wide,
      0,
      sin * root + cos * wide,
      cos * root + sin * wide,
      0,
      sin * root - cos * wide,
      cos * tip,
      0.3 + (i % 4) * 0.09,
      sin * tip,
    );
  }
  return upright(position);
})();

const FLOWER = (() => {
  const petals = Array.from({ length: 5 }, (_, i) =>
    new CircleGeometry(0.055, 4)
      .translate(0.06, 0, 0)
      .rotateX(-Math.PI / 2)
      .rotateZ(0.3)
      .rotateY((i / 5) * TAU),
  );
  return mergeGeometries(petals).translate(0, 0.36, 0);
})();

/** Blades of grass are lit like the ground they grow on, whichever way they point. */
function upright(position: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  const normals = position.map((_, i) => (i % 3 === 1 ? 1 : 0));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  return geometry;
}

export function tuft(to: MeshBuilder, random: Random, x: number, y: number, z: number): void {
  const color = choose(random, ['#8fbd45', '#a8c94e', '#6fa23c', '#c9bd5a', '#7fae48']);
  const size = 0.8 + random() * 0.8;
  to.add(TUFT, color, place(x, y, z, random() * TAU, size), (_x, h) => 0.65 + h * 1.4);
}

export function flower(to: MeshBuilder, random: Random, x: number, y: number, z: number): void {
  const color = choose(random, ['#ff5f8f', '#ff5f8f', '#ffcf45', '#fff4ea', '#c98bff']);
  to.add(FLOWER, color, place(x, y, z, random() * TAU, 1 + random() * 0.9));
}

/** One palm leaf: a drooping spine with a leaflet on either side every few centimetres. */
function frond(length: number, droop: number): BufferGeometry {
  const position: number[] = [];
  const spine = (t: number) =>
    new Vector3(t * length, Math.sin(t * 2.1) * length * 0.22 - t * t * length * droop, 0);
  const steps = 18;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const [a, b] = [spine(t), spine(t + 0.055)];
    const reach = length * 0.3 * Math.sin(Math.PI * Math.min(0.95, t * 0.85 + 0.1));
    for (const side of [-1, 1]) {
      const tip = spine(Math.min(1, t + 0.14)).add(new Vector3(0, -reach * 0.55, side * reach));
      position.push(...a.toArray(), ...b.toArray(), ...tip.toArray());
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  // Both halves of the leaf face the sky.
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) {
    if (normal.getY(i) < 0) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  }
  return geometry;
}

const COCONUT = new SphereGeometry(0.24, 7, 6);

export function palm(
  leaves: MeshBuilder,
  wood: MeshBuilder,
  random: Random,
  x: number,
  z: number,
  size: number,
  lean: number,
): void {
  const base = place(x, -0.1, z, 0, size);
  const path = new QuadraticBezierCurve3(
    new Vector3(0, 0, 0),
    new Vector3(lean * 0.2, 4.2, 0),
    new Vector3(lean * 2, 7.2, 0),
  );
  const [steps, sides] = [22, 8];
  const trunk = new TubeGeometry(path, steps, 0.24, sides);
  const position = trunk.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const centre = path.getPointAt(t);
    const thick = (1.28 - 0.5 * t + 0.5 * Math.exp(-t * 14)) * (i % 2 ? 1.07 : 0.97);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(position, k).sub(centre).multiplyScalar(thick).add(centre);
      position.setXYZ(k, v.x, v.y, v.z);
    }
  }
  trunk.computeVertexNormals();
  wood.add(trunk, '#a5876a', base, (_x, y) => (Math.round((y / 7.2) * steps) % 2 ? 1.05 : 0.8));

  const count = 16;
  for (let i = 0; i < count; i++) {
    const leaf = frond(3.4 + random() * 1.2, 0.26 + random() * 0.3)
      .rotateZ(0.6 - (i / count) * 1.15)
      .rotateY((i / count) * TAU * 2 + random() * 0.4)
      .translate(lean * 2, 7.2, 0);
    leaves.add(leaf, ['#3a8a42', '#55a047', '#86b544'][i % 3] ?? '#55a047', base);
    leaf.dispose();
  }
  for (let i = 0; i < 3; i++) {
    const at = place(lean * 2 + Math.cos(i * 2.1) * 0.28, 6.95, Math.sin(i * 2.1) * 0.28);
    wood.add(COCONUT, '#6a4320', at.premultiply(base));
  }
}
