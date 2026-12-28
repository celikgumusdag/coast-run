import { BufferGeometry, Color, Float32BufferAttribute, Matrix3, Matrix4, Vector3 } from 'three';

/** Brightness of a vertex, from its position within its own part. */
export type Shade = (x: number, y: number, z: number) => number;

const tint = new Color();
const point = new Vector3();
const straight = new Matrix4();
const normalMatrix = new Matrix3();

/**
 * Collects many small parts into one mesh with vertex colours. A stretch of
 * coast with hundreds of plants and houses is then a handful of draw calls.
 * Parts are written straight into the result: the coast has 10,000 of them, and
 * the player waits while it is built.
 */
export class MeshBuilder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly color: number[] = [];
  private readonly index: number[] = [];

  add(part: BufferGeometry, color: string, place = straight, shade?: Shade): this {
    const position = part.getAttribute('position');
    if (!position) throw new Error('A part needs a shape');
    if (!part.hasAttribute('normal')) part.computeVertexNormals();
    const normal = part.getAttribute('normal');
    normalMatrix.getNormalMatrix(place);
    tint.set(color);
    const first = this.position.length / 3;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      const light = shade ? shade(point.x, point.y, point.z) : 1;
      this.color.push(tint.r * light, tint.g * light, tint.b * light);
      point.applyMatrix4(place);
      this.position.push(point.x, point.y, point.z);
      point.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      this.normal.push(point.x, point.y, point.z);
    }
    const count = part.index?.count ?? position.count;
    for (let i = 0; i < count; i++) this.index.push(first + (part.index?.getX(i) ?? i));
    return this;
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    for (const name of ['position', 'normal', 'color'] as const) {
      geometry.setAttribute(name, new Float32BufferAttribute(this[name], 3));
    }
    return geometry.setIndex(this.index);
  }
}

/** Position, turn around the vertical axis, and size. */
export function place(
  x: number,
  y: number,
  z: number,
  turn = 0,
  size: number | [number, number, number] = 1,
): Matrix4 {
  const scale = typeof size === 'number' ? [size, size, size] : size;
  return new Matrix4()
    .makeRotationY(turn)
    .scale(new Vector3(...(scale as [number, number, number])))
    .setPosition(x, y, z);
}
