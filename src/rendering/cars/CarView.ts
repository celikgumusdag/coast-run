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
import { NosView } from './NosView';
import { SmokeView } from './SmokeView';
import { LOOKS, sirenLamp, windowsCode } from './shapes';

interface Model {
  shape: CarShape;
  /** Shell, wheels and lamps in one, for cars whose wheels nobody watches. */
  whole: BufferGeometry;
  /** The same with a fifth of the triangles. */
  far: BufferGeometry;
  wheels: readonly Wheel[];
}

const LAMPS = 1.15;
/** From this many metres away the simpler shape looks the same. */
const FAR = 30;
/** The sun's shadows end before this distance. */
const SHADOWS = 140;

const models = new Map<CarId, Model>();

function model(id: CarId): Model {
  const known = models.get(id);
  if (known) return known;
  const builder = LOOKS[id].build(new CarBuilder());
  const shape = builder.build();
  const far = inOne(LOOKS[id].build(new CarBuilder(true)).build());
  const made = { shape, whole: inOne(shape), far, wheels: builder.wheels };
  models.set(id, made);
  return made;
}

/** Shaping a car takes a while; this one can be shown without a wait. */
export const isShaped = (id: CarId): boolean => models.has(id);

function inOne({ shell, lamps, wheel }: CarShape): BufferGeometry {
  const wheels = [...wheel].map(([w, geometry]) => geometry.clone().translate(w.x, w.radius, w.z));
  return mergeGeometries([shell, lamps, ...wheels]);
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
        )
        .replace(
          '#include <opaque_fragment>',
          `if (vKind > 5.5) outgoingLight = vTint * ${LAMPS};
          #include <opaque_fragment>`,
        )}`;
  };
}

const shadowShape = new PlaneGeometry(3, 5.5).rotateX(-Math.PI / 2);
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

/** How the player's car moves right now. */
export interface Motion {
  /** Metres driven since the start. */
  readonly travelled: number;
  readonly burning: boolean;
  readonly drifting: boolean;
  /** The steering wheel, from -1 to 1. */
  readonly tilt: number;
  readonly sway: number;
  readonly slip: number;
  readonly bob: number;
  /** Seconds; 0 keeps everything still. */
  readonly time: number;
}

/** One car on the road. */
export class CarView {
  readonly group = new Group();
  /** Everything that leans and rolls; the shadow on the road does not. */
  private readonly chassis = new Group();
  private readonly wheels: Mesh[] = [];
  private readonly radii: number[] = [];
  private readonly paint: { value: Color };
  private readonly shell: Mesh;
  private readonly nos: NosView | null = null;
  private readonly smoke: SmokeView | null = null;
  private readonly siren: MeshBasicMaterial[] = [];

  /** The hero car has turning wheels, a varnished paint and nitrous. */
  constructor(
    private readonly id: CarId,
    hero: boolean,
    paint: string = LOOKS[id].paint,
  ) {
    this.paint = { value: new Color(paint) };
    const { shape, whole, wheels } = model(id);
    const look = { envMapIntensity: 1.4 };
    const material = hero
      ? new MeshPhysicalMaterial({ ...look, clearcoat: 0.8, clearcoatRoughness: 0.16 })
      : new MeshStandardMaterial(look);
    material.onBeforeCompile = dressShader(id, wheels, this.paint);
    material.customProgramCacheKey = () => `car-${id}`;
    this.shell = this.add(hero ? shape.shell : whole, material);

    if (hero) {
      for (const wheel of wheels) {
        const geometry = shape.wheel.get(wheel);
        if (!geometry) continue;
        const mesh = this.add(geometry, material);
        mesh.position.set(wheel.x, wheel.radius, wheel.z);
        // Steered first, then rolled.
        mesh.rotation.order = 'YXZ';
        this.wheels.push(mesh);
        this.radii.push(wheel.radius);
      }
      const lamps = new MeshBasicMaterial({ vertexColors: true });
      lamps.color.setScalar(LAMPS);
      this.add(shape.lamps, lamps).castShadow = false;
    }

    if (LOOKS[id].siren) {
      for (const side of [-1, 1]) {
        const light = new MeshBasicMaterial({ color: side < 0 ? '#ff2020' : '#2060ff' });
        this.siren.push(light);
        this.add(sirenLamp(side), light).castShadow = false;
      }
    }
    if (LOOKS[id].underglow) this.glow('#35c8ff', 0, 0.25, 2.3, 1.9, 0.45);
    if (hero) {
      this.nos = new NosView(id);
      this.chassis.add(this.nos.group);
      this.smoke = new SmokeView();
      this.group.add(this.smoke.puffs);
    }

    const shadow = new Mesh(
      shadowShape,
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

  /** Traffic only: spares the graphics card what cannot be seen from `metres` away. */
  simplify(metres: number): void {
    const { whole, far } = model(this.id);
    this.shell.geometry = metres > FAR ? far : whole;
    this.shell.castShadow = metres < SHADOWS;
  }

  repaint(color: string): void {
    this.paint.value.set(color);
  }

  drive({ travelled, burning, drifting, tilt, sway, slip, bob, time }: Motion): void {
    this.wheels.forEach((wheel, i) => {
      wheel.rotation.x = -travelled / (this.radii[i] ?? 1);
      // The front wheels point where the car is going, also while the tail is out.
      if (wheel.position.z < 0) wheel.rotation.y = slip - tilt * 0.3;
    });
    this.nos?.update(burning, time, time === 0);
    this.smoke?.update(drifting, slip, time);
    // The nose turns with the real movement; the body leans to the outside.
    this.chassis.rotation.set(0, -sway * 0.085 - slip, sway * 0.022 + slip * 0.09);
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
    this.nos?.dispose();
    this.smoke?.dispose();
    this.group.traverse((object) => {
      if (object instanceof Mesh && object.material instanceof Material) object.material.dispose();
      if (!(object instanceof Sprite)) return;
      object.material.map?.dispose();
      object.material.dispose();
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
