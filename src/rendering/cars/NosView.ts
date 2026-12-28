import {
  AdditiveBlending,
  Color,
  ConeGeometry,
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
const sparkShape = new PlaneGeometry(0.62, 0.62);

/** The flames behind the player's car while the nitrous burns. */
export class NosView {
  readonly group = new Group();
  private readonly flame: Flame;
  private readonly jets: { mesh: Mesh; width: number }[] = [];
  private readonly sparks: { mesh: Mesh; material: MeshBasicMaterial }[] = [];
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
    for (let i = 0; i < SPARKS; i++) {
      // Painted, not added to the light behind: the pictures stay readable against the sky.
      const material = new MeshBasicMaterial({
        map: picture,
        transparent: true,
        depthWrite: false,
      });
      this.sparks.push({ mesh: this.add(new Mesh(sparkShape, material)), material });
    }
    this.group.visible = false;
  }

  update(burning: boolean, time: number, calm: boolean): void {
    this.strength += ((burning ? 1 : 0) - this.strength) * 0.25;
    this.group.visible = this.strength > 0.03;
    if (!this.group.visible) return;
    const { pipes, y, length } = this.flame;

    this.light.opacity = this.strength * 0.8;
    this.jets.forEach(({ mesh, width }, i) => {
      const flicker = calm ? 1 : 0.85 + 0.15 * Math.sin(time * 60 + i * 1.7);
      mesh.scale.set(width, width, length * (0.5 + width / 2) * this.strength * flicker);
    });
    this.sparks.forEach(({ mesh, material }, i) => {
      const age = calm ? i / SPARKS : (time / LIFE + i / SPARKS) % 1;
      const side = Math.sin(i * 12.9) * 0.9;
      const rise = Math.sin(i * 7.3) * 0.5 + 0.35;
      mesh.position.set(
        (pipes[i % pipes.length] ?? 0) + side * age,
        y + rise * age,
        BACK + 0.5 + age * REACH,
      );
      mesh.rotation.z = calm ? 0 : Math.sin(i * 5.1) * age * 2;
      mesh.scale.setScalar(0.45 + age * 0.75);
      material.opacity = (1 - age) * this.strength;
    });
  }

  dispose(): void {
    for (const { mesh } of this.jets) (mesh.material as MeshBasicMaterial).dispose();
    this.light.map?.dispose();
    this.light.dispose();
    this.sparks[0]?.material.map?.dispose();
    for (const { material } of this.sparks) material.dispose();
  }

  private add(mesh: Mesh): Mesh {
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }
}
