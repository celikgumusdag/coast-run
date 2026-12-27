import { isTablet, TOUCH_SCREEN } from '../config/device';
import { CONFIG, PLAYER_Z } from '../config/game';
import { defaultRandom, type Random } from '../utils/random';
import { drawPlayerCar } from './cars/drawPlayerCar';
import { Fireworks } from './Fireworks';
import { drawCheckpoint, drawMarkerBonus, drawPauseHint, drawPenalty } from './layers/messages';
import { drawMiniMap } from './layers/miniMap';
import { RoadLayer } from './layers/road';
import { drawSky } from './layers/sky';
import { projectRoad } from './projection';
import type { Scene, Viewport } from './Scene';

/** Composes a frame from the layers, back to front. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly view: Viewport = { width: 0, height: 0, projectionWidth: 0, scale: 1 };
  private readonly road: RoadLayer;
  private readonly fireworks: Fireworks;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calmMotion = false,
    private readonly random: Random = defaultRandom,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw on a canvas');
    this.ctx = ctx;
    this.road = new RoadLayer(calmMotion);
    this.fireworks = new Fireworks(random);
    this.resize();
  }

  resize(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { view, canvas } = this;
    view.width = canvas.clientWidth;
    view.height = canvas.clientHeight;
    canvas.width = view.width * dpr;
    canvas.height = view.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.projectionWidth = Math.min(view.width, view.height * 1.4);
    view.scale = isTablet() ? 1.4 : 1;
  }

  resetCelebration(): void {
    this.fireworks.reset();
  }

  celebrate(dt: number): void {
    if (!this.calmMotion) this.fireworks.draw(this.ctx, dt, this.view);
  }

  draw(scene: Scene): void {
    const { ctx, view, calmMotion } = this;
    const { player } = scene;

    // The canvas can change size without a window resize: Safari may run the
    // script before the stylesheet applies, and its toolbars come and go.
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth !== view.width || clientHeight !== view.height) this.resize();

    drawSky(ctx, view);

    // Everything in the world shakes together after a knock. Only during the
    // race: the shake fades as the player moves, so it would freeze on otherwise.
    ctx.save();
    if (scene.racing && player.shake > 0.5 && !calmMotion) {
      ctx.translate((this.random() - 0.5) * player.shake, (this.random() - 0.5) * player.shake);
    }
    this.road.draw(ctx, scene, projectRoad(player, scene.track, view), view);
    this.drawPlayer(scene);
    ctx.restore();

    if (scene.inRace && !scene.toddler) drawMiniMap(ctx, player, scene.nextCheckpoint, view);
    if (scene.penaltyAnim > 0 && scene.racing)
      drawPenalty(ctx, scene.penaltyAnim, view, calmMotion);
    if (scene.markerAnim > 0 && scene.racing)
      drawMarkerBonus(ctx, scene.markerAnim, view, calmMotion);
    if (scene.flash > 0) drawCheckpoint(ctx, scene.toddler, view);
    if (scene.paused && !TOUCH_SCREEN) drawPauseHint(ctx, view);
  }

  private drawPlayer(scene: Scene): void {
    const { width: W, height: H, projectionWidth } = this.view;
    const { player } = scene;
    const size = ((CONFIG.DEPTH / PLAYER_Z) * CONFIG.ROAD * projectionWidth) / 2;
    const speedRatio = player.speed / CONFIG.MAX_SPEED;
    const bob =
      scene.racing && !this.calmMotion ? Math.sin(scene.elapsed * 26) * speedRatio * 2.2 : 0;
    // On touch screens the car sits above the steering buttons when upright,
    // and between them when sideways.
    const bottomOffset = !scene.touch || W > H ? 24 : (scene.toddler ? 160 : 140) * this.view.scale;

    drawPlayerCar(this.ctx, W / 2, H - bottomOffset + bob, size * 0.44, player.car, {
      brake: scene.braking,
      steerTilt: player.steerTilt,
      speedRatio,
    });
  }
}
