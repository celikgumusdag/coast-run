import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  FogExp2,
  HalfFloatType,
  HemisphereLight,
  MathUtils,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene as ThreeScene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CONFIG } from '../config/game';
import type { CarId } from './cars';
import { CarView } from './cars/CarView';
import { TrafficView } from './cars/TrafficView';
import { Quality } from './Quality';
import type { Scene, Viewport } from './Scene';
import { installBend, updateBend } from './world/bend';
import { Coast, Horizon } from './world/Coast';
import { CoinView } from './world/CoinView';
import { Landmarks } from './world/landmarks';
import { NosCanView } from './world/NosCanView';
import { Sea } from './world/sea';
import { HAZE, Sky, SUN, skyReflections } from './world/sky';
import { PLAYER_AT, ROAD, toMetres } from './world/units';

const DISTANCE = 9.4;
const HEIGHT = 3.9;
const COINS_AHEAD = 72_000;
/** Milliseconds between pictures while nothing is being raced: about 30 a second. */
const UNHURRIED = 30;

export const createRenderer = (canvas: HTMLCanvasElement, alpha = false): WebGLRenderer => {
  const renderer = new WebGLRenderer({ canvas, alpha, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
};

/** Low sun from ahead, the evening sky all around, and a little light from behind. */
export function addLights(scene: ThreeScene): DirectionalLight {
  scene.add(new HemisphereLight('#c4b0ff', '#5a4a28', 1));
  const sun = new DirectionalLight('#ff9a48', 2.4);
  sun.position
    .copy(SUN)
    .multiplyScalar(120)
    .add(new Vector3(-30, 14, 0));
  const fill = new DirectionalLight('#ffd0dc', 1.7);
  fill.position.set(8, 10, 20);
  scene.add(sun, sun.target, fill);
  return sun;
}

/** The three-dimensional coast, seen from behind the player's car. */
export class World {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new ThreeScene();
  private readonly camera = new PerspectiveCamera(56, 1, 0.3, 1800);
  private readonly sky: Sky;
  private readonly sea = new Sea();
  private readonly coast = new Coast();
  private readonly horizon = new Horizon();
  private readonly landmarks = new Landmarks();
  private readonly coins = new CoinView();
  private readonly cans = new NosCanView();
  private readonly traffic: TrafficView;
  private readonly quality = new Quality();
  private readonly sun: DirectionalLight;
  /**
   * Every level of quality draws through these passes. Drawing straight to the screen, or without
   * shadows, needs other shaders, and building those halfway a race stops an iPhone for seconds.
   */
  private readonly composer: EffectComposer;
  private readonly bloom = new UnrealBloomPass(new Vector2(1, 1), 0.42, 0.6, 0.9);
  private player: { id: CarId; view: CarView } | null = null;
  private prepared = false;
  private cameraX = 0;
  private turn = 0;
  private drawn = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly calm: boolean,
  ) {
    installBend();
    this.renderer = createRenderer(canvas);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.traffic = new TrafficView(calm);
    this.sky = new Sky(this.renderer);
    canvas.addEventListener('webglcontextrestored', () => this.sky.paint());

    const { scene } = this;
    scene.environment = skyReflections(this.renderer);
    scene.environmentIntensity = 0.55;
    scene.fog = new FogExp2(new Color(HAZE), 0.0036);
    this.sun = addLights(scene);
    const { sun } = this;
    sun.target.position.set(0, 0, -25);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 40, bottom: -26, far: 260 });
    sun.shadow.mapSize.setScalar(2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    scene.add(this.sky.mesh, this.sea.mesh, this.horizon.group, this.coast.group);
    scene.add(this.landmarks.group, this.traffic.group, this.coins.group, this.cans.group);
    this.composer = this.createComposer();
  }

  resize({ width, height }: Viewport): void {
    if (!width || !height) return;
    this.drawn = 0; // A new size clears the canvas, so the next picture cannot wait.
    const { level } = this.quality;
    const wanted = Math.min(devicePixelRatio || 1, 2);
    const ratio = Math.min(wanted, Math.sqrt(level.pixels / (width * height)));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.bloom.enabled = level.bloom;
    // The shaders keep looking for shadows, but nothing draws them and they weigh nothing.
    this.renderer.shadowMap.autoUpdate = level.shadows;
    this.sun.shadow.intensity = level.shadows ? 1 : 0;
  }

  draw(scene: Scene, view: Viewport): void {
    const now = performance.now();
    // Behind a menu only the sea moves; half the pictures save the battery.
    if (!scene.racing && this.quality.settled) {
      this.quality.rest(now);
      if (now - this.drawn < UNHURRIED) return;
    } else if (this.quality.measure(now)) {
      this.resize(view);
    }
    const since = Math.min(0.05, (now - this.drawn) / 1000);
    this.drawn = now;
    const { player } = scene;
    const at = toMetres(player.pos);
    const time = now / 1000;

    updateBend(scene.track, player.pos);
    this.coast.update(at);
    this.sea.update(at, this.calm ? 0 : time);
    this.landmarks.update(scene, at);
    this.traffic.update(
      [...scene.traffic.cars, ...scene.traffic.passed],
      player.pos,
      player.car.id,
    );
    const { pos } = player;
    this.coins.update(scene.coins.onRoad(pos, pos + COINS_AHEAD), pos, this.calm ? 0 : time);
    this.cans.update(scene.cans.onRoad(pos, pos + COINS_AHEAD), pos, this.calm ? 0 : time);
    this.placePlayer(scene, at, time);
    this.follow(player.x * ROAD * 0.88, player.pos > 0 ? since : 1);
    this.placeCamera(scene, view);

    // In a bend the horizon slides sideways, as it does when a car turns.
    const curve = scene.track.curveAt(Math.floor(player.pos / CONFIG.SEG) + 20);
    this.turn += (curve * 0.022 - this.turn) * 0.02;
    this.horizon.update(this.turn);
    this.sky.mesh.rotation.y = this.turn * 0.35;

    if (!scene.racing) this.prepare();
    this.composer.render();
  }

  /** Behind the menu there is time to ready what the race will show for the first time. */
  private prepare(): void {
    if (!this.prepared) this.buildShaders(this.scene);
    this.prepared = true;
    const car = this.traffic.prepare();
    if (car) this.buildShaders(car.group);
  }

  /** Also for what is out of sight. Three.js picks a shader by where the picture goes. */
  private buildShaders(things: Object3D): void {
    this.renderer.setRenderTarget(this.composer.readBuffer);
    this.renderer.compile(things, this.camera, this.scene);
    this.renderer.setRenderTarget(null);
  }

  private placePlayer(scene: Scene, at: number, time: number): void {
    const { player } = scene;
    // The menu shows the car itself.
    const visible = scene.inRace || player.pos > 0;
    // Picking a car after a win does not touch this one until the next race.
    const replace = scene.racing || !visible;
    if (!this.player || (replace && this.player.id !== player.car.id)) {
      if (this.player) {
        this.scene.remove(this.player.view.group);
        this.player.view.dispose();
      }
      this.player = { id: player.car.id, view: new CarView(player.car.id, true) };
      this.scene.add(this.player.view.group);
      this.buildShaders(this.player.view.group);
    }
    const { view } = this.player;
    view.group.visible = visible;
    if (!visible) return;
    view.moveTo(player.x * ROAD, PLAYER_AT);
    const speed = player.speed / CONFIG.MAX_SPEED;
    const bob =
      scene.racing && !this.calm ? Math.abs(Math.sin(scene.elapsed * 26)) * speed * 0.025 : 0;
    view.drive({
      travelled: at,
      burning: scene.racing && player.burning,
      drifting: scene.racing && player.drifting,
      tilt: player.steerTilt,
      sway: player.sway,
      slip: player.slip,
      bob,
      time: this.calm ? 0 : time,
    });
  }

  /** The camera comes after the car, so that the car is seen to move to the side. */
  private follow(x: number, seconds: number): void {
    this.cameraX += (x - this.cameraX) * (1 - Math.exp(-seconds * 8));
  }

  private placeCamera(scene: Scene, { width, height, scale }: Viewport): void {
    const { camera } = this;
    const { player } = scene;
    const upright = width < height;
    const speed = player.speed / CONFIG.MAX_SPEED;

    // A narrow screen needs a taller view to keep the road in sight.
    const across = MathUtils.degToRad(43);
    const down = MathUtils.degToRad(54 + (this.calm ? 0 : speed * 7));
    const angle = Math.max(down, 2 * Math.atan(Math.tan(across / 2) / camera.aspect));
    camera.fov = MathUtils.radToDeg(angle);

    let [x, y] = [this.cameraX, HEIGHT];
    // Only during the race: the shake fades as the player moves, so it would freeze on otherwise.
    if (scene.racing && player.shake > 0.5 && !this.calm) {
      x += (Math.random() - 0.5) * player.shake * 0.035;
      y += (Math.random() - 0.5) * player.shake * 0.035;
    }
    camera.position.set(x, y, PLAYER_AT + DISTANCE);

    // On touch screens the car sits above the steering buttons when upright,
    // and between them when sideways.
    const buttons = scene.touch && upright ? 146 * scale : 0;
    const bottom = Math.max(buttons, height * (upright ? 0.12 : 0.1));
    const below = Math.atan(HEIGHT / (DISTANCE - 2.2));
    const pitch = below - Math.atan((1 - (2 * bottom) / height) * Math.tan(angle / 2));
    camera.rotation.set(-pitch, 0, this.calm ? 0 : -player.steerTilt * 0.014 - player.slip * 0.04);
    camera.updateProjectionMatrix();
  }

  private createComposer(): EffectComposer {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    const composer = new EffectComposer(this.renderer, target);
    composer.addPass(new RenderPass(this.scene, this.camera));
    composer.addPass(this.bloom);
    composer.addPass(new OutputPass());
    return composer;
  }
}
