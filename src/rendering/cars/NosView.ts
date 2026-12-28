import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  ConeGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three';
import { glowTexture, painted } from '../world/Coast';
import type { CarId } from '.';
import { FLAMES, type Flame } from './flames';

const SPARKS = 22;
/** Seconds a spark lives, and how far it flies towards the camera. */
const LIFE = 0.55;
const REACH = 4.2;
const BACK = 2.35;

const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending };
/** A cone pointing backwards with its wide end on the pipe. */
const jetShape = new ConeGeometry(0.2, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
const poolShape = new PlaneGeometry(6, 8, 1, 8).rotateX(-Math.PI / 2);
/** Half the diagonal of a spark, and where its corners are: angle, and place in the picture. */
const CORNER = 0.31 * Math.SQRT2;
const CORNERS = [
  [0.75 * Math.PI, 0, 1],
  [0.25 * Math.PI, 1, 1],
  [1.25 * Math.PI, 0, 0],
  [1.75 * Math.PI, 1, 0],
] as const;

/** All sparks in one mesh: a draw call for each would be a tenth of the whole picture. */
function sparkShape(): BufferGeometry {
  const shape = new BufferGeometry();
  const all = Array.from({ length: SPARKS }, (_, i) => i);
  const uv = all.flatMap(() => CORNERS.flatMap(([, u, v]) => [u, v]));
  const [position, color] = [
    new Float32BufferAttribute(SPARKS * 12, 3).setUsage(DynamicDrawUsage),
    new Float32BufferAttribute(new Float32Array(SPARKS * 16).fill(1), 4),
  ];
  shape.setAttribute('position', position);
  shape.setAttribute('color', color.setUsage(DynamicDrawUsage));
  shape.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return shape.setIndex(all.flatMap((i) => [0, 2, 1, 2, 3, 1].map((k) => i * 4 + k)));
}

/** The flames behind the player's car while the nitrous burns. */
export class NosView {
  readonly group = new Group();
  private readonly flame: Flame;
  private readonly jets: { mesh: Mesh; width: number }[] = [];
  private readonly sparks: Mesh<BufferGeometry, MeshBasicMaterial>;
  /** The light the flames throw on the road. */
  private readonly light: MeshBasicMaterial;
  /** Fades in and out instead of switching. */
  private strength = 0;

  constructor(id: CarId) {
    this.flame = FLAMES[id];
    const { edge, core, pipes, y, spark } = this.flame;
    const outer = new MeshBasicMaterial({ ...glowing, color: new Color(edge), opacity: 0.75 });
    const inner = new MeshBasicMaterial({ ...glowing, color: new Color(core), opacity: 0.9 });
    for (const x of pipes) {
      for (const [material, width] of [
        [outer, 1],
        [inner, 0.5],
      ] as const) {
        const mesh = this.add(new Mesh(jetShape, material));
        mesh.position.set(x, y, BACK);
        this.jets.push({ mesh, width });
      }
    }
    this.light = new MeshBasicMaterial({ ...glowing, map: glowTexture(), color: edge });
    const pool = this.add(new Mesh(poolShape, this.light));
    pool.position.set(0, 0.12, BACK + 1.6);
    const picture = painted(64, 64, (g) => {
      g.translate(32, 32);
      spark(g);
    });
    // Painted, not added to the light behind: the pictures stay readable against the sky.
    this.sparks = new Mesh(
      sparkShape(),
      new MeshBasicMaterial({
        map: picture,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.sparks.position.z = BACK + 0.5;
    this.add(this.sparks);
    this.group.visible = false;
  }

  update(burning: boolean, time: number, calm: boolean): void {
    this.strength += ((burning ? 1 : 0) - this.strength) * 0.25;
    this.group.visible = this.strength > 0.03;
    if (!this.group.visible) return;
    const { length } = this.flame;

    this.light.opacity = this.strength * 0.8;
    this.jets.forEach(({ mesh, width }, i) => {
      const flicker = calm ? 1 : 0.85 + 0.15 * Math.sin(time * 60 + i * 1.7);
      mesh.scale.set(width, width, length * (0.5 + width / 2) * this.strength * flicker);
    });
    const phase = calm ? 0 : (time / LIFE) % 1;
    // The oldest spark is nearest to the camera, so it is drawn last.
    const youngest = Math.ceil((1 - phase) * SPARKS);
    for (let n = 0; n < SPARKS; n++) this.placeSpark(n, (youngest + n) % SPARKS, phase, calm);
    this.sparks.geometry.getAttribute('position').needsUpdate = true;
    this.sparks.geometry.getAttribute('color').needsUpdate = true;
  }

  private placeSpark(slot: number, i: number, phase: number, calm: boolean): void {
    const { pipes, y } = this.flame;
    const position = this.sparks.geometry.getAttribute('position');
    const color = this.sparks.geometry.getAttribute('color');
    const age = (phase + i / SPARKS) % 1;
    const middle = (pipes[i % pipes.length] ?? 0) + Math.sin(i * 12.9) * 0.9 * age;
    const height = y + (Math.sin(i * 7.3) * 0.5 + 0.35) * age;
    const turn = calm ? 0 : Math.sin(i * 5.1) * age * 2;
    const size = CORNER * (0.45 + age * 0.75);
    for (const [k, [angle]] of CORNERS.entries()) {
      position.setXYZ(
        slot * 4 + k,
        middle + Math.cos(angle + turn) * size,
        height + Math.sin(angle + turn) * size,
        age * REACH,
      );
      color.setW(slot * 4 + k, (1 - age) * this.strength);
    }
  }

  dispose(): void {
    for (const { mesh } of this.jets) (mesh.material as MeshBasicMaterial).dispose();
    this.light.map?.dispose();
    this.light.dispose();
    this.sparks.material.map?.dispose();
    this.sparks.material.dispose();
    this.sparks.geometry.dispose();
  }

  private add(mesh: Mesh): Mesh {
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }
}
