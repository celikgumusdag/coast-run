import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  RepeatWrapping,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from 'three';
import { shareBend } from './bend';
import { seeded } from './random';
import { buildStretch, LENGTH, type Stretch, VARIANTS } from './stretch';

/** Stretches in place at any time: one around the camera, the rest ahead. */
const VISIBLE = 8;
/** Only things this near throw a shadow. */
const SHADOWS = 2;
/** At the start of a race the camera is in this stretch; it and the next ones are built at once. */
const FIRST = -1;
const AT_ONCE = 3;

export function painted(
  width: number,
  height: number,
  paint: (g: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g) paint(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A soft round light. */
export const glowTexture = (): CanvasTexture =>
  painted(64, 64, (g) => {
    const light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, 'rgba(255,255,255,1)');
    light.addColorStop(0.25, 'rgba(255,255,255,.45)');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = light;
    g.fillRect(0, 0, 64, 64);
  });

/** Asphalt with darker tracks where the tyres run. */
function asphalt(): CanvasTexture {
  const random = seeded(77);
  const size = 1024;
  const texture = painted(size, size, (g) => {
    g.fillStyle = '#4e4957';
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 26000; i++) {
      g.fillStyle = ['#5c5665', '#423e4b', '#6a626e', '#48444f'][Math.floor(random() * 4)] ?? '';
      g.fillRect(random() * size, random() * size, 2, 2 + random() * 3);
    }
    for (const lane of [1 / 6, 1 / 2, 5 / 6]) {
      for (const wheel of [-0.055, 0.055]) {
        const x = (lane + wheel) * size;
        const track = g.createLinearGradient(x - 24, 0, x + 24, 0);
        track.addColorStop(0, '#2a273000');
        track.addColorStop(0.5, '#2a273099');
        track.addColorStop(1, '#2a273000');
        g.fillStyle = track;
        g.fillRect(x - 24, 0, 48, size);
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Leaves let light through, so their dark side is not turned away from the sky. */
function leafMaterial(): MeshLambertMaterial {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: '#1f2c0c',
  });
  material.onBeforeCompile = (shader) => {
    shareBend(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;',
    );
  };
  material.customProgramCacheKey = () => 'leaves';
  return material;
}

/** An endless road: stretches that fall behind the camera are put back in front. */
export class Coast {
  readonly group = new Group();
  /** By variant; those far away are built after the first picture. */
  private readonly stretches: (Stretch | undefined)[] = [];
  private readonly slots: { root: Group; meshes: Mesh[]; lamps: Points }[] = [];
  private first = Number.NaN;

  constructor() {
    for (let i = 0; i < AT_ONCE; i++) this.build(FIRST + i);
    const materials = [
      new MeshStandardMaterial({ map: asphalt(), roughness: 0.8 }),
      new MeshLambertMaterial({ vertexColors: true }),
      new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
      leafMaterial(),
      new MeshBasicMaterial({ vertexColors: true, color: new Color(2.4, 2.4, 2.4) }),
    ];
    const glow = new PointsMaterial({
      map: glowTexture(),
      color: '#ffb45e',
      size: 3.4,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      opacity: 0.75,
    });
    for (let i = 0; i < VISIBLE; i++) {
      const root = new Group();
      const meshes = materials.map((material) => {
        const mesh = new Mesh(new BufferGeometry(), material);
        // The graphics card moves the vertices, so their old bounds mean nothing.
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        root.add(mesh);
        return mesh;
      });
      const lamps = new Points(new BufferGeometry(), glow);
      lamps.frustumCulled = false;
      root.add(lamps);
      this.group.add(root);
      this.slots.push({ root, meshes, lamps });
    }
  }

  /** `at`: how far the camera has come, in metres. */
  update(at: number): void {
    // Half a stretch of margin keeps the road under and behind the camera.
    const first = Math.floor((at - 20) / LENGTH);
    if (this.buildNext(first) || first !== this.first) {
      this.first = first;
      for (let i = 0; i < VISIBLE; i++) this.fill(first + i);
    }
    for (let i = 0; i < VISIBLE; i++) {
      const slot = this.slots[mod(first + i, VISIBLE)];
      if (slot) slot.root.position.z = at - (first + i) * LENGTH;
    }
  }

  /** One stretch per picture, the nearest first, so that the player never waits for all of them. */
  private buildNext(first: number): boolean {
    for (let i = 0; i < VISIBLE; i++) if (this.build(first + i)) return true;
    return false;
  }

  /** Returns false if the stretch was there already. */
  private build(index: number): boolean {
    const variant = mod(index, VARIANTS);
    if (this.stretches[variant]) return false;
    this.stretches[variant] = buildStretch(variant);
    return true;
  }

  private fill(index: number): void {
    const slot = this.slots[mod(index, VISIBLE)];
    const stretch = this.stretches[mod(index, VARIANTS)];
    if (!slot) return;
    slot.root.visible = stretch !== undefined;
    if (!stretch) return;
    const { road, land, solid, leaves, lights, lamps } = stretch;
    for (const [i, geometry] of [road, land, solid, leaves, lights].entries()) {
      const mesh = slot.meshes[i];
      if (!mesh) continue;
      mesh.geometry = geometry;
      mesh.castShadow = (i === 2 || i === 3) && index - this.first < SHADOWS;
    }
    slot.lamps.geometry = lamps;
  }
}

const mod = (n: number, size: number) => ((n % size) + size) % size;

/** Mountains and islands on the horizon. They hardly move, which makes them look far away. */
export class Horizon {
  readonly group = new Group();

  constructor() {
    const random = seeded(4);
    const layer = (
      [z, x0, x1, high, color, rough]: [number, number, number, number, string, number],
      phase: number,
    ) => {
      const shape = new Shape().moveTo(x0, -2);
      for (let i = 0; i <= 90; i++) {
        const t = i / 90;
        const hump = 0.55 + 0.3 * Math.sin(t * 7 + phase) + 0.15 * Math.sin(t * 19 + phase * 3);
        const y = -2 + Math.sin(Math.PI * t) ** 0.6 * high * hump + (random() - 0.5) * rough;
        shape.lineTo(x0 + (x1 - x0) * t, y);
      }
      shape.lineTo(x1, -2);
      const mesh = new Mesh(
        new ShapeGeometry(shape),
        new ShaderMaterial({
          uniforms: {
            top: { value: new Color(color) },
            foot: { value: new Color('#f0a08c') },
            high: { value: high * 0.7 },
          },
          vertexShader:
            'varying float y; void main() { y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `uniform vec3 top, foot; uniform float high; varying float y;
            void main() { gl_FragColor = vec4(mix(foot, top, smoothstep(-.1, 1., y / high)), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            }`,
        }),
      );
      mesh.position.z = z;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    };
    layer([-1300, -120, 1000, 175, '#b9697f', 5], 1.2);
    layer([-1050, 10, 900, 118, '#8a4a78', 4], 3.4);
    layer([-820, 90, 760, 76, '#613761', 3], 5.1);
    layer([-1160, -930, -190, 66, '#a85d80', 3], 2.2);
    layer([-900, -810, -430, 34, '#714070', 2], 0.7);
  }

  update(turn: number): void {
    this.group.rotation.y = turn;
  }
}
