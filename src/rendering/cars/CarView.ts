import {
  AdditiveBlending,
  type BufferGeometry,
  type CanvasTexture,
  Color,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bendAt, shareBend } from '../world/bend';
import { glowTexture, painted } from '../world/Coast';
import type { CarId } from '.';
import { CarBuilder, type CarShape, type Wheel } from './CarBuilder';
import { LOOKS, sirenLamp, windowsCode } from './shapes';

interface Model {
  shape: CarShape;
  /** Shell and wheels in one, for cars whose wheels nobody watches. */
  whole: BufferGeometry;
  wheels: readonly Wheel[];
}

const models = new Map<CarId, Model>();

function model(id: CarId): Model {
  const known = models.get(id);
  if (known) return known;
  const builder = LOOKS[id].build(new CarBuilder());
  const shape = builder.build();
  const wheels = [...shape.wheel].map(([w, geometry]) =>
    geometry.clone().translate(w.x, w.radius, w.z),
  );
  const made = { shape, whole: mergeGeometries([shape.shell, ...wheels]), wheels: builder.wheels };
  models.set(id, made);
  return made;
}

/** Cuts the wheel arches and windows, and gives rubber, metal and glass their shine. */
function dressShader(id: CarId, wheels: readonly Wheel[], paint: { value: Color }) {
  const { body = '', windows } = LOOKS[id];
  const arches = wheels
    .filter(({ x }) => x > 0)
    .map(
      ({ z, radius }) =>
        `length(p.yz - vec2(${radius.toFixed(3)}, ${z.toFixed(3)})) < ${(radius * 1.17).toFixed(3)}`,
    )
    .join(' || ');
  return (shader: WebGLProgramParametersWithUniforms) => {
    shareBend(shader);
    shader.uniforms.paint = paint;
    shader.vertexShader = `attribute float kind; attribute vec3 color;
      varying float vKind; varying vec3 vTint, vPlace, vOut;
      ${shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vKind = kind; vTint = color; vPlace = position; vOut = normal;`,
      )}`;
    shader.fragmentShader = `uniform vec3 paint; varying float vKind; varying vec3 vTint, vPlace, vOut;
      ${shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `bool glass = false;
          vec3 p = vPlace;
          vec3 n = normalize(vOut);
          diffuseColor.rgb = vKind < 2.5 ? vTint * paint : vTint;
          if (vKind < 1.5 && abs(p.x) > .6 && (${arches || 'false'})) discard;
          if (vKind < .5) { ${body} }
          else if (vKind < 1.5) {
            ${windows ? windowsCode(windows) : ''}
            ${id === 'van' ? 'if (p.y > 1.16) diffuseColor.rgb = vec3(.93, .84, .7); if (abs(p.y - 1.16) < .025) diffuseColor.rgb = vec3(.75);' : ''}
            if (glass) diffuseColor.rgb = vec3(.006, .008, .02);
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = glass ? .16 : vKind > 4.5 ? .36 : vKind > 3.5 ? .2 : vKind > 2.5 ? .75 : ${id === 'cyber' ? '.3' : '.36'};`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `float metalnessFactor = glass ? .55 : vKind > 4.5 ? .2 : vKind > 3.5 ? .95 : vKind > 2.5 ? .05 : ${id === 'cyber' ? '.8' : '.35'};`,
        )}`;
  };
}

const softShadow = (() => {
  let texture: CanvasTexture | undefined;
  return () => {
    texture ??= painted(128, 128, (g) => {
      const dark = g.createRadialGradient(64, 64, 8, 64, 64, 63);
      dark.addColorStop(0, 'rgba(8,2,16,.95)');
      dark.addColorStop(0.55, 'rgba(8,2,16,.72)');
      dark.addColorStop(1, 'rgba(8,2,16,0)');
      g.fillStyle = dark;
      g.fillRect(0, 0, 128, 128);
    });
    return texture;
  };
})();

const LAMPS = 1.15;
const BRAKING = 2.6;

/** One car on the road. */
export class CarView {
  readonly group = new Group();
  /** Everything that leans and rolls; the shadow on the road does not. */
  private readonly chassis = new Group();
  private readonly wheels: Mesh[] = [];
  private readonly radii: number[] = [];
  private readonly lamps: MeshBasicMaterial;
  private readonly glows: Sprite[] = [];
  private readonly siren: MeshBasicMaterial[] = [];

  /** The hero car has turning wheels, a varnished paint and glowing brake lights. */
  constructor(id: CarId, hero: boolean, paint: string = LOOKS[id].paint) {
    const { shape, whole, wheels } = model(id);
    const look = { envMapIntensity: 1.4 };
    const material = hero
      ? new MeshPhysicalMaterial({ ...look, clearcoat: 0.8, clearcoatRoughness: 0.16 })
      : new MeshStandardMaterial(look);
    material.onBeforeCompile = dressShader(id, wheels, { value: new Color(paint) });
    material.customProgramCacheKey = () => `car-${id}`;
    this.add(hero ? shape.shell : whole, material);

    if (hero) {
      for (const wheel of wheels) {
        const geometry = shape.wheel.get(wheel);
        if (!geometry) continue;
        const mesh = this.add(geometry, material);
        mesh.position.set(wheel.x, wheel.radius, wheel.z);
        this.wheels.push(mesh);
        this.radii.push(wheel.radius);
      }
    }

    this.lamps = new MeshBasicMaterial({ vertexColors: true });
    this.lamps.color.setScalar(LAMPS);
    this.add(shape.lamps, this.lamps).castShadow = false;

    if (LOOKS[id].siren) {
      for (const side of [-1, 1]) {
        const light = new MeshBasicMaterial({ color: side < 0 ? '#ff2020' : '#2060ff' });
        this.siren.push(light);
        this.add(sirenLamp(side), light).castShadow = false;
      }
    }
    if (LOOKS[id].underglow) this.glow('#35c8ff', 0, 0.25, 2.3, 1.9, 0.45);
    if (hero) {
      for (const x of [-0.66, 0.66]) this.glows.push(this.glow('#ff2018', x, 0.85, 2.5, 1.05, 0));
    }

    const shadow = new Mesh(
      new PlaneGeometry(3, 5.5).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        map: softShadow(),
        transparent: true,
        depthWrite: false,
        opacity: 0.8,
      }),
    );
    shadow.position.y = 0.07;
    shadow.frustumCulled = false;
    this.group.add(shadow, this.chassis);
  }

  /** Sideways and forward place in metres. The road's bend is added by the graphics card. */
  moveTo(x: number, z: number): void {
    this.group.position.set(x, 0, z);
    // Turned the way the road goes.
    this.group.rotation.y = Math.atan2(bendAt(z - 2) - bendAt(z + 2), 4) * -0.6;
  }

  drive(travelled: number, braking: boolean, tilt: number, bob: number, time: number): void {
    this.wheels.forEach((wheel, i) => {
      wheel.rotation.x = -travelled / (this.radii[i] ?? 1);
    });
    this.lamps.color.setScalar(braking ? BRAKING : LAMPS);
    for (const glow of this.glows) glow.material.opacity = braking ? 0.7 : 0;
    this.chassis.rotation.set(0, -tilt * 0.1, tilt * 0.035);
    this.chassis.position.y = bob;
    this.siren.forEach((light, i) => {
      light.color
        .set(i ? '#2060ff' : '#ff2020')
        .multiplyScalar(Math.floor(time * 6) % 2 === i ? 3 : 0.4);
    });
  }

  /** Thrown off the road after a crash; `progress` runs from 0 to 1. */
  tumble(progress: number, direction: number, calm: boolean): void {
    const { position, rotation } = this.chassis;
    position.set(direction * progress * 9, Math.sin(progress * Math.PI * 0.8) * 4.5, -progress * 6);
    if (!calm) rotation.set(progress * 4, direction * progress * 5, -direction * progress * 7);
    this.chassis.scale.setScalar(1 - Math.max(0, progress - 0.6) * 2.4);
  }

  settle(): void {
    this.chassis.position.set(0, 0, 0);
    this.chassis.rotation.set(0, 0, 0);
    this.chassis.scale.setScalar(1);
  }

  dispose(): void {
    this.group.traverse((object) => {
      if (object instanceof Mesh && object.material instanceof Material) object.material.dispose();
    });
  }

  private add(geometry: BufferGeometry, material: Material): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.chassis.add(mesh);
    return mesh;
  }

  private glow(
    color: string,
    x: number,
    y: number,
    z: number,
    size: number,
    opacity: number,
  ): Sprite {
    const sprite = new Sprite(
      new SpriteMaterial({
        map: glowTexture(),
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    this.chassis.add(sprite);
    return sprite;
  }
}
