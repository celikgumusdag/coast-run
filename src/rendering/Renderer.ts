import { isTablet, TOUCH_SCREEN } from '../config/device';
import { CONFIG } from '../config/game';
import { defaultRandom, type Random } from '../utils/random';
import { Fireworks } from './Fireworks';
import {
  drawCash,
  drawCheckpoint,
  drawClosePass,
  drawMarkerBonus,
  drawPauseHint,
  drawPenalty,
} from './layers/messages';
import { drawMiniMap } from './layers/miniMap';
import { drawSpeedLines } from './layers/speedLines';
import type { Scene, Viewport } from './Scene';
import { World } from './World';

/** Composes a frame: the 3D world, and flat on top of it the map, messages and fireworks. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly view: Viewport = { width: 0, height: 0, scale: 1 };
  private readonly world: World;
  private readonly fireworks: Fireworks;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly overlay: HTMLCanvasElement,
    private readonly calmMotion = false,
    random: Random = defaultRandom,
  ) {
    const ctx = overlay.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw on a canvas');
    this.ctx = ctx;
    this.world = new World(canvas, calmMotion);
    this.fireworks = new Fireworks(random);
    this.resize();
  }

  resize(): void {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { view, canvas, overlay } = this;
    view.width = canvas.clientWidth;
    view.height = canvas.clientHeight;
    view.scale = isTablet() ? 1.4 : 1;
    overlay.width = view.width * dpr;
    overlay.height = view.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.world.resize(view);
  }

  resetCelebration(): void {
    this.fireworks.reset();
  }

  celebrate(dt: number): void {
    if (!this.calmMotion) this.fireworks.draw(this.ctx, dt, this.view);
  }

  draw(scene: Scene): void {
    const { ctx, view, calmMotion } = this;

    // The canvas can change size without a window resize: Safari may run the
    // script before the stylesheet applies, and its toolbars come and go.
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth !== view.width || clientHeight !== view.height) this.resize();

    this.world.draw(scene, view);

    ctx.clearRect(0, 0, view.width, view.height);
    const fast = scene.player.speed / CONFIG.MAX_SPEED - 0.95;
    if (scene.racing && !calmMotion && !scene.toddler && fast > 0) {
      drawSpeedLines(ctx, Math.min(1, fast * 2.5), scene.elapsed, view);
    }
    if (scene.inRace && !scene.toddler) {
      drawMiniMap(ctx, scene.player, scene.nextCheckpoint, view);
    }
    if (scene.penaltyAnim > 0 && scene.racing)
      drawPenalty(ctx, scene.penaltyAnim, view, calmMotion);
    if (scene.markerAnim > 0 && scene.racing)
      drawMarkerBonus(ctx, scene.markerAnim, view, calmMotion);
    if (scene.cashAnim > 0 && scene.racing)
      drawCash(ctx, scene.cashPop, scene.cashAnim, view, calmMotion);
    if (scene.closeAnim > 0 && scene.racing) drawClosePass(ctx, scene.closeAnim, view, calmMotion);
    if (scene.flash > 0) drawCheckpoint(ctx, scene.toddler, view);
    if (scene.paused && !TOUCH_SCREEN) drawPauseHint(ctx, view);
  }
}
