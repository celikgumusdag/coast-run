import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** What a part is made of. The car's shader treats each kind in its own way. */
export const KIND = { body: 0, cabin: 1, paint: 2, matte: 3, metal: 4, gloss: 5, lamp: 6 } as const;
type Kind = keyof typeof KIND;

/** One cross-section of a body: where along the car, half width, bottom and top. */
export type Section = readonly [z: number, half: number, bottom: number, top: number];

export type Point3 = readonly [x: number, y: number, z: number];

export interface Wheel {
  x: number;
  z: number;
  radius: number;
  width: number;
}

/** The finished shapes of one car. */
export interface CarShape {
  shell: BufferGeometry;
  lamps: BufferGeometry;
  wheel: Map<Wheel, BufferGeometry>;
}

/**
 * Stretches a skin over cross-sections. `square` rounds the corners: 2 is an
 * ellipse, 8 almost a box. `lean` narrows everything above `belt`.
 */
function loft(
  sections: readonly Section[],
  square: number,
  lean: number,
  belt: number,
  coarse: boolean,
) {
  const [along, around] = coarse ? [22, 20] : [44, 44];
  const curve = (k: 1 | 2 | 3) =>
    new CatmullRomCurve3(
      sections.map((s) => new Vector3(s[0], s[k], 0)),
      false,
      'centripetal',
    );
  const [halves, bottoms, tops] = [curve(1), curve(2), curve(3)];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= along; i++) {
    const t = i / along;
    const { x: z, y: half } = halves.getPoint(t);
    const [bottom, top] = [bottoms.getPoint(t).y, tops.getPoint(t).y];
    for (let j = 0; j < around; j++) {
      const angle = (j / around) * Math.PI * 2;
      const round = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square);
      const y = (bottom + top) / 2 + ((top - bottom) / 2) * round(Math.sin(angle));
      position.push(half * round(Math.cos(angle)) * (1 - lean * Math.max(0, y - belt)), y, z);
      if (i === along) continue;
      const [a, b] = [i * around + j, i * around + ((j + 1) % around)];
      index.push(a, b, a + around, b, b + around, a + around);
    }
  }
  for (const [ring, front] of [
    [0, true],
    [along, false],
  ] as const) {
    const start = ring * around;
    let y = 0;
    for (let j = 0; j < around; j++) y += position[(start + j) * 3 + 1] ?? 0;
    const centre = position.length / 3;
    position.push(0, y / around, position[start * 3 + 2] ?? 0);
    for (let j = 0; j < around; j++) {
      const [a, b] = [start + j, start + ((j + 1) % around)];
      if (front) index.push(centre, b, a);
      else index.push(centre, a, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const TYRE = '#17151a';
const RIM = '#c9ccd8';
const tint = new Color();

/** Tyre, rim, spokes and brake disc, with the outside facing positive x. */
function wheelParts(
  radius: number,
  width: number,
  spokes: number,
  coarse: boolean,
): [BufferGeometry, Kind, string][] {
  const half = width / 2;
  const profile = [
    [0.64, -0.85],
    [0.85, -1],
    [0.95, -0.9],
    [1, -0.65],
    [1, 0.65],
    [0.95, 0.9],
    [0.85, 1],
    [0.64, 0.85],
  ].map(([r, x]) => new Vector2((r ?? 0) * radius, (x ?? 0) * half));
  const face = half * 0.72;
  const round = coarse ? 12 : 28;
  const parts: [BufferGeometry, Kind, string][] = [
    [new LatheGeometry(profile, round).rotateZ(-Math.PI / 2), 'matte', TYRE],
    [
      new CylinderGeometry(radius * 0.65, radius * 0.65, 0.04, 20).rotateZ(-Math.PI / 2),
      'matte',
      TYRE,
    ],
    [
      new TorusGeometry(radius * 0.66, radius * 0.05, coarse ? 3 : 6, round)
        .rotateY(Math.PI / 2)
        .translate(face, 0, 0),
      'metal',
      RIM,
    ],
    [
      new CylinderGeometry(radius * 0.13, radius * 0.16, 0.07, 12)
        .rotateZ(-Math.PI / 2)
        .translate(face - 0.01, 0, 0),
      'metal',
      RIM,
    ],
  ];
  for (let i = 0; i < spokes; i++) {
    const size = [0.035, radius * 0.56, radius * 0.15] as const;
    const spoke = (coarse ? new BoxGeometry(...size) : new RoundedBoxGeometry(...size, 1, 0.01))
      .translate(face - 0.015, radius * 0.38, 0)
      .rotateX((i / spokes) * Math.PI * 2);
    parts.push([spoke, 'metal', RIM]);
  }
  return parts;
}

/** Puts a car together from bodywork, boxes, tubes and lamps. Metres; the front points to -z. */
export class CarBuilder {
  private readonly shell: BufferGeometry[] = [];
  private readonly lamps: BufferGeometry[] = [];
  readonly wheels: Wheel[] = [];
  private spokes = 5;

  /** `coarse`: with far fewer triangles, for a car that is only seen from afar. */
  constructor(private readonly coarse = false) {}

  body(sections: readonly Section[], square = 5, lean = 0.16, belt = 0.7, color = '#fff'): this {
    return this.part(loft(sections, square, lean, belt, this.coarse), 'body', color);
  }

  cabin(sections: readonly Section[], square = 4.2, lean = 0.42, belt = 0.95): this {
    return this.part(loft(sections, square, lean, belt, this.coarse), 'cabin', '#fff');
  }

  /** A closed skin without windows or wheel arches. */
  pod(sections: readonly Section[], x: number, color = '#fff', square = 4): this {
    return this.part(loft(sections, square, 0, 9, this.coarse).translate(x, 0, 0), 'paint', color);
  }

  part(geometry: BufferGeometry, kind: Kind, color: string): this {
    // White takes the car's own colour; anything else keeps the colour it was given.
    const shiny = kind === 'paint' && color !== '#fff' ? 'gloss' : kind;
    this.shell.push(dress(geometry, KIND[shiny], color));
    return this;
  }

  box(
    size: Point3,
    at: Point3,
    kind: Kind = 'matte',
    color = '#141218',
    turn: Point3 = [0, 0, 0],
  ): this {
    return this.part(solid(size, at, turn, this.coarse), kind, color);
  }

  /** The same box on both sides of the car. */
  pair(size: Point3, [x, y, z]: Point3, kind: Kind = 'matte', color = '#141218'): this {
    return this.box(size, [x, y, z], kind, color).box(size, [-x, y, z], kind, color);
  }

  lamp(size: Point3, [x, y, z]: Point3, color = '#ff1420', both = true): this {
    for (const side of both ? [-1, 1] : [1]) {
      const lamp = solid(size, [x * side, y, z], [0, 0, 0], this.coarse);
      this.lamps.push(dress(lamp, KIND.lamp, color));
    }
    return this;
  }

  tube(from: Point3, to: Point3, radius = 0.04, kind: Kind = 'metal', color = '#e6e8ee'): this {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const way = b.clone().sub(a);
    const geometry = new CylinderGeometry(radius, radius, way.length(), 8);
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
    geometry.applyMatrix4(
      new Matrix4().makeRotationFromQuaternion(turn).setPosition(a.add(b).divideScalar(2)),
    );
    return this.part(geometry, kind, color);
  }

  exhaust(x: number, y: number, z: number, radius = 0.068): this {
    for (const side of [-1, 1]) {
      this.tube([x * side, y, z - 0.2], [x * side, y, z], radius);
      this.tube([x * side, y, z - 0.1], [x * side, y, z + 0.004], radius * 0.8, 'matte', TYRE);
    }
    return this;
  }

  axle(z: number, x: number, radius: number, width: number, spokes = 5): this {
    this.spokes = spokes;
    for (const side of [-1, 1]) this.wheels.push({ x: x * side, z, radius, width });
    return this;
  }

  build(): CarShape {
    const wheel = new Map(
      this.wheels.map((w) => {
        const parts = wheelParts(w.radius, w.width, this.spokes, this.coarse).map(
          ([geometry, kind, color]) => dress(geometry, KIND[kind], color),
        );
        const geometry = mergeGeometries(parts);
        // Half a turn shows the good side on the left as well.
        if (w.x < 0) geometry.rotateY(Math.PI);
        return [w, geometry] as const;
      }),
    );
    return { shell: mergeGeometries(this.shell), lamps: mergeGeometries(this.lamps), wheel };
  }
}

function solid(size: Point3, at: Point3, turn: Point3, coarse: boolean): BufferGeometry {
  const radius = Math.min(0.05, Math.min(...size) * 0.45);
  const box = coarse ? new BoxGeometry(...size) : new RoundedBoxGeometry(...size, 2, radius);
  return box.applyMatrix4(
    new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at),
  );
}

/** Gives every part the same set of attributes, so they can become one mesh. */
function dress(source: BufferGeometry, kind: number, color: string): BufferGeometry {
  const geometry = source;
  geometry.deleteAttribute('uv');
  const { count } = geometry.getAttribute('position');
  if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i));
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  tint.set(color);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) tint.toArray(colors, i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('kind', new BufferAttribute(new Float32Array(count).fill(kind), 1));
  return geometry;
}
