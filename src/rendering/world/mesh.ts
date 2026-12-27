import { BufferAttribute, type BufferGeometry, Color, Matrix4, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Brightness of a vertex, from its position within its own part. */
export type Shade = (x: number, y: number, z: number) => number;

const tint = new Color();

/**
 * Collects many small parts into one mesh with vertex colours. A stretch of
 * coast with hundreds of plants and houses is then a handful of draw calls.
 */
export class MeshBuilder {
  private readonly parts: BufferGeometry[] = [];

  add(part: BufferGeometry, color: string, place?: Matrix4, shade?: Shade): this {
    const geometry = part.clone();
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    }
    const { position } = geometry.attributes;
    if (!position) throw new Error('A part needs a shape');
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    if (!geometry.index) {
      geometry.setIndex(Array.from({ length: position.count }, (_, i) => i));
    }
    tint.set(color);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const light = shade ? shade(position.getX(i), position.getY(i), position.getZ(i)) : 1;
      colors.set([tint.r * light, tint.g * light, tint.b * light], i * 3);
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    if (place) geometry.applyMatrix4(place);
    this.parts.push(geometry);
    return this;
  }

  build(): BufferGeometry {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    return merged;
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
