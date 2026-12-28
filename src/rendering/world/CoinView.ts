import { Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import type { Coin } from '../../entities/Coins';
import { painted } from './Coast';
import { ROAD, toMetres } from './units';

const POOL = 24;

/** The dollar sign, drawn on a square canvas. The colour of the edge waits in an unused corner. */
function drawFace(g: CanvasRenderingContext2D, size: number): void {
  const middle = size / 2;
  g.fillStyle = '#f2a900';
  g.fillRect(0, 0, size, size);
  g.fillStyle = '#ffd23f';
  g.beginPath();
  g.arc(middle, middle, size * 0.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#7a4a00';
  g.font = `800 ${size * 0.68}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('$', middle, middle * 1.05);
  g.fillStyle = '#c97f00';
  g.fillRect(0, 0, size / 16, size / 16);
}

/** Dollar coins that sway over the road. */
export class CoinView {
  readonly group = new Group();
  private readonly coins: Mesh[];

  constructor() {
    const face = new MeshBasicMaterial({
      // Brighter than white, so that they glow in the dusk.
      color: new Color(1.25, 1.2, 1.05),
      map: painted(256, 256, (g) => drawFace(g, 256)),
    });
    const shape = new CylinderGeometry(0.8, 0.8, 0.16, 28)
      .rotateY(Math.PI / 2)
      .rotateX(Math.PI / 2);
    // Edge and faces share one picture, so a coin is drawn in one go instead of three.
    const uv = shape.getAttribute('uv');
    const edge = shape.groups[0]?.count ?? 0;
    for (let i = 0; i < edge; i++) uv.setXY(shape.index?.getX(i) ?? 0, 1 / 32, 31 / 32);
    shape.clearGroups();
    this.coins = Array.from({ length: POOL }, () => {
      const coin = new Mesh(shape, face);
      coin.frustumCulled = false;
      return coin;
    });
    this.group.add(...this.coins);
  }

  update(coins: readonly Coin[], pos: number, time: number): void {
    for (const [i, mesh] of this.coins.entries()) {
      const coin = coins[i];
      mesh.visible = coin !== undefined;
      if (!coin) continue;
      mesh.position.set(coin.x * ROAD, 1.15, toMetres(pos - coin.z));
      mesh.rotation.y = Math.sin(time * 3 + coin.z / 1800) * 0.55;
    }
  }
}
