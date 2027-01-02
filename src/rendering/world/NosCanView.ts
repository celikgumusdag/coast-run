import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import type { NosCan } from '../../entities/NosCans';
import { painted } from './Coast';
import { ROAD, toMetres } from './units';

const POOL = 4;

/** A red fuel can with its handle, spout and "NOS" on the side. */
function drawCan(g: CanvasRenderingContext2D, size: number): void {
  const at = (v: number) => v * size;
  g.lineJoin = 'round';
  g.strokeStyle = '#fff6e9';
  g.lineWidth = at(0.045);
  g.fillStyle = '#e5243b';
  // Spout and cap
  g.beginPath();
  g.moveTo(at(0.66), at(0.27));
  g.lineTo(at(0.78), at(0.08));
  g.lineTo(at(0.9), at(0.16));
  g.lineTo(at(0.8), at(0.33));
  g.closePath();
  g.fill();
  g.stroke();
  // Body, cut off at the top right
  g.beginPath();
  g.moveTo(at(0.14), at(0.2));
  g.lineTo(at(0.64), at(0.2));
  g.lineTo(at(0.86), at(0.4));
  g.lineTo(at(0.86), at(0.94));
  g.lineTo(at(0.14), at(0.94));
  g.closePath();
  g.fill();
  g.stroke();
  // Handle
  g.fillStyle = '#fff6e9';
  g.fillRect(at(0.24), at(0.27), at(0.32), at(0.08));
  g.font = `900 ${at(0.28)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('NOS', at(0.5), at(0.65));
}

/** Nitrous cans that bob over the road. */
export class NosCanView {
  readonly group = new Group();
  private readonly cans: Mesh[];

  constructor() {
    const face = new MeshBasicMaterial({
      color: new Color(1.2, 1.15, 1.15),
      map: painted(256, 256, (g) => drawCan(g, 256)),
      transparent: true,
      alphaTest: 0.5,
    });
    const shape = new PlaneGeometry(2.1, 2.1);
    this.cans = Array.from({ length: POOL }, () => {
      const can = new Mesh(shape, face);
      can.frustumCulled = false;
      return can;
    });
    this.group.add(...this.cans);
  }

  update(cans: readonly NosCan[], pos: number, time: number): void {
    for (const [i, mesh] of this.cans.entries()) {
      const can = cans[i];
      mesh.visible = can !== undefined;
      if (!can) continue;
      mesh.position.set(can.x * ROAD, 1.4 + Math.sin(time * 4) * 0.15, toMetres(pos - can.z));
    }
  }
}
