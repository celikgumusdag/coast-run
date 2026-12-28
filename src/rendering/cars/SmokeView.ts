import {
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
} from 'three';
import { glowTexture } from '../world/Coast';

const PUFFS = 26;
/** Seconds a puff lives, and how far it stays behind in that time. */
const LIFE = 0.7;
const REACH = 7;
const REAR = 1.5;
const TYRE = 0.85;

/** Smoke from the back tyres while the car drifts. */
export class SmokeView {
  readonly puffs: Points<BufferGeometry, PointsMaterial>;
  private strength = 0;

  constructor() {
    const shape = new BufferGeometry();
    const position = new Float32BufferAttribute(PUFFS * 3, 3);
    const color = new Float32BufferAttribute(new Float32Array(PUFFS * 4).fill(1), 4);
    shape.setAttribute('position', position.setUsage(DynamicDrawUsage));
    shape.setAttribute('color', color.setUsage(DynamicDrawUsage));
    this.puffs = new Points(
      shape,
      new PointsMaterial({
        map: glowTexture(),
        color: '#f3dfe8',
        size: 2.6,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.puffs.frustumCulled = false;
    this.puffs.visible = false;
  }

  /** `slip` is the angle of the slide; the smoke blows towards the outside of the bend. */
  update(drifting: boolean, slip: number, time: number): void {
    this.strength += ((drifting ? 1 : 0) - this.strength) * 0.12;
    this.puffs.visible = this.strength > 0.03 && time > 0;
    if (!this.puffs.visible) return;
    const position = this.puffs.geometry.getAttribute('position');
    const color = this.puffs.geometry.getAttribute('color');
    for (let i = 0; i < PUFFS; i++) {
      const age = (time / LIFE + i / PUFFS) % 1;
      const side = i % 2 ? TYRE : -TYRE;
      position.setXYZ(
        i,
        side + (Math.sin(i * 12.9) * 0.7 - slip * 2) * age,
        0.25 + (0.7 + Math.sin(i * 7.3) * 0.4) * age,
        REAR + REACH * age,
      );
      color.setW(i, (1 - age) * Math.min(1, age * 6) * 0.55 * this.strength);
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
  }

  dispose(): void {
    this.puffs.material.map?.dispose();
    this.puffs.material.dispose();
    this.puffs.geometry.dispose();
  }
}
