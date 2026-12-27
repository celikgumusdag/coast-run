import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from 'three';
import { CHECKPOINT_DIST, CONFIG, FINISH_DIST } from '../../config/game';
import type { Scene } from '../Scene';
import { bendAt } from './bend';
import { painted } from './Coast';
import { drawHourglass } from './hourglass';
import { MeshBuilder, place } from './mesh';
import { seeded } from './random';
import { ROAD, toMetres } from './units';

const FONT = "'Racing Sans One', Impact, sans-serif";

function sign(text: string): ReturnType<typeof painted> {
  const [w, h] = [2048, 256];
  return painted(w, h, (g) => {
    g.fillStyle = '#231b40';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) {
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? '#fff6e9' : '#141030';
        g.fillRect(i * 32, j * 28, 32, 28);
      }
    }
    g.fillStyle = '#ffd23f';
    g.font = `150px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, 162);
  });
}

/** An arch over the road. */
function gate(text: string): Group {
  const group = new Group();
  const frame = new MeshBuilder();
  const lights = new MeshBuilder();
  for (const side of [-1, 1]) {
    const x = side * (ROAD + 1.4);
    frame.add(new BoxGeometry(0.7, 7.4, 0.7), '#3a2e60', place(x, 3.7, 0));
    lights.add(new BoxGeometry(0.14, 6.6, 0.06), '#ffd23f', place(x, 3.5, 0.38));
  }
  frame.add(new BoxGeometry(ROAD * 2 + 3.6, 1.75, 0.5), '#231b40', place(0, 7.2, 0));
  const board = sign(text);
  const face = new Mesh(
    new PlaneGeometry(ROAD * 2 + 3.2, 1.6, 8, 1),
    new MeshBasicMaterial({ map: board }),
  );
  face.position.set(0, 7.2, 0.27);
  const body = new Mesh(frame.build(), new MeshLambertMaterial({ vertexColors: true }));
  body.castShadow = true;
  const glow = new MeshBasicMaterial({ vertexColors: true, color: new Color(1.8, 1.8, 1.8) });
  group.add(body, new Mesh(lights.build(), glow), face);
  // The lettering waits for its font, which may arrive after the first picture.
  document.fonts?.load(`150px ${FONT}`).then(() => {
    face.material.map = sign(text);
    face.material.needsUpdate = true;
    board.dispose();
  }, noFont);
  return group;
}
/** Without the display font the sign keeps the fallback lettering. */
const noFont = () => {};

/** A flat patch across the road. */
function strip(half: number, long: number, color: string): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(half * 2, long, 1, 8).rotateX(-Math.PI / 2).translate(0, 0.06, -long / 2),
    new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.35 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

function chequers(): Mesh {
  const builder = new MeshBuilder();
  const size = (ROAD * 2) / 8;
  const tile = new PlaneGeometry(size, size).rotateX(-Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 4; j++) {
      const at = place(-ROAD + size * (i + 0.5), 0.06, -size * (j + 0.5));
      builder.add(tile, (i + j) % 2 ? '#17172b' : '#ffffff', at);
    }
  }
  return new Mesh(builder.build(), new MeshLambertMaterial({ vertexColors: true }));
}

function lighthouse(): Group {
  const random = seeded(21);
  const solid = new MeshBuilder();
  const rock = new DodecahedronGeometry(1, 0);
  for (let i = 0; i < 26; i++) {
    const size = 3 + random() * 5;
    const at = place((random() - 0.5) * 30, -1.5 + random() * 2, (random() - 0.5) * 14, i, [
      size,
      size * 0.7,
      size,
    ]);
    solid.add(rock, random() > 0.5 ? '#5a3d4c' : '#4a3040', at);
  }
  for (let i = 0; i < 5; i++) {
    const [top, bottom] = [1.72 - i * 0.18, 1.9 - i * 0.18];
    const ring = new CylinderGeometry(top, bottom, 3.4, 16);
    solid.add(ring, i % 2 ? '#d9343c' : '#fff1de', place(0, 5.6 + i * 3.4, 0));
  }
  solid.add(new CylinderGeometry(1.5, 1.5, 0.35, 16), '#33202c', place(0, 21, 0));
  solid.add(new ConeGeometry(1.4, 1.5, 12), '#d9343c', place(0, 23.5, 0));
  const lamp = new Mesh(
    new CylinderGeometry(0.9, 0.9, 1.6, 10).translate(0, 22, 0),
    new MeshBasicMaterial({ color: new Color(3, 2.6, 1.6) }),
  );
  const group = new Group();
  group.add(new Mesh(solid.build(), new MeshLambertMaterial({ vertexColors: true })), lamp);
  return group;
}

function boat(): Mesh {
  const sail = (points: number[]) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    return geometry;
  };
  const geometry = new MeshBuilder()
    .add(new SphereGeometry(1, 10, 6), '#4a2a50', place(0, 0, 0, 0, [2.1, 0.55, 0.65]))
    .add(sail([0.2, 0.6, 0, 2.8, 0.6, 0, 0.2, 6.6, 0]), '#fff0e0')
    .add(sail([-2, 0.6, 0, -0.2, 0.6, 0, -0.2, 5.2, 0]), '#ffe2d0')
    .build();
  return new Mesh(
    geometry,
    new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, emissive: '#3a2020' }),
  );
}

/** Gates, lines and the hourglass, and what passes by at sea. */
export class Landmarks {
  readonly group = new Group();
  private readonly checkpoint = gate('CHECKPOINT');
  private readonly finish = gate('FINISH');
  private readonly line = strip(ROAD, 1.4, '#ffd23f');
  private readonly chequers = chequers();
  private readonly pad = strip(ROAD * CONFIG.MARKER_HALF_WIDTH, 6, '#35d0a0');
  private readonly hourglass: Sprite;
  /** Things at sea come back every `every` metres. */
  private readonly passing: { object: Group | Mesh; x: number; from: number; every: number }[];

  constructor() {
    const picture = painted(256, 256, (g) => drawHourglass(g, 256));
    this.hourglass = new Sprite(new SpriteMaterial({ map: picture, fog: false }));
    this.hourglass.scale.setScalar(3.4);
    this.group.add(this.checkpoint, this.finish, this.line, this.chequers, this.pad);
    this.group.add(this.hourglass);
    this.passing = [
      { object: lighthouse(), x: -92, from: 215, every: 1500 },
      { object: boat(), x: -46, from: 100, every: 620 },
      { object: boat(), x: -120, from: 290, every: 830 },
      { object: boat(), x: -70, from: 470, every: 1130 },
    ];
    for (const { object } of this.passing) this.group.add(object);
    this.group.traverse((object) => {
      object.frustumCulled = false;
    });
  }

  update(scene: Scene, at: number): void {
    const { pos } = scene.player;
    const put = (object: { position: { z: number }; visible: boolean }, units: number | null) => {
      const z = units === null ? 1 : toMetres(pos - units);
      object.visible = units !== null && z < 12 && z > -390;
      object.position.z = z;
    };
    const next =
      Math.max(1, Math.ceil((pos - CONFIG.SEG * 10) / CHECKPOINT_DIST)) * CHECKPOINT_DIST;
    const checkpoint = next < scene.finish ? next : null;
    put(this.checkpoint, checkpoint);
    put(this.line, checkpoint);
    put(this.finish, scene.finish);
    put(this.chequers, scene.finish);

    const marker = !scene.toddler && scene.nextMarker < FINISH_DIST ? scene.nextMarker : null;
    put(this.pad, marker);
    put(this.hourglass, marker);
    this.hourglass.position.y = 2.9 + Math.sin(at * 0.05) * 0.12;
    // Sprites have a shader of their own that knows nothing of bends.
    this.hourglass.position.x = bendAt(this.hourglass.position.z);

    for (const { object, x, from, every } of this.passing) {
      const ahead = (((from - at) % every) + every) % every;
      object.visible = ahead < 420;
      object.position.set(x, -0.9, -ahead);
    }
  }
}
