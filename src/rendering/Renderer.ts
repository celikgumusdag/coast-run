import { isTablet, TOUCH_SCREEN } from '../config/device';
import { CONFIG, PLAYER_Z } from '../config/game';
import { defaultRandom, type Random } from '../utils/random';
import { Fireworks } from './Fireworks';
import {
  drawCash,
  drawCheckpoint,
  drawCombo,
  drawFeat,
  drawMarkerBonus,
  drawPauseHint,
  drawPenalty,
} from './layers/messages';
import { drawMiniMap } from './layers/miniMap';
import { drawSpeedLines } from './layers/speedLines';
import type { Scene, Viewport } from './Scene';
import { World } from './World';

/** How strong the speed lines are, from 0 to 1. */
function streaks({ player, racing }: Scene): number {
  const fast = player.speed / CONFIG.MAX_SPEED - 0.95;
  return racing ? Math.max(0, Math.min(1, fast * 2.5)) : 0;
}

/** Tells two different overlays apart; null while a message moves. */
function describeOverlay(scene: Scene): string | null {
  const { player, nextCheckpoint, inRace, paused } = scene;
  if (scene.flash > 0) return null;
  const { penaltyAnim, markerAnim, cashAnim, featAnim, combo } = scene;
  if (scene.racing && penaltyAnim + markerAnim + cashAnim + featAnim > 0) return null;
  if (streaks(scene) > 0) return null;
  // The map counts down in steps of 10 metres.
  const left = Math.round((nextCheckpoint - player.pos - PLAYER_Z) / (CONFIG.METERS_PER_UNIT * 10));
  const chain = combo.count > 1 ? `${combo.count} ${combo.left.toFixed(1)}` : '';
  return inRace ? `${left} ${nextCheckpoint} ${player.car.id} ${paused} ${chain}` : `${paused}`;
}

/** Composes a frame: the 3D world, and flat on top of it the map, messages and fireworks. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly view: Viewport = { width: 0, height: 0, scale: 1 };
  private readonly world: World;
  private readonly fireworks: Fireworks;
  /** What the overlay shows now; null when it has to be drawn again. */
  private shown: string | null = null;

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
    this.shown = null;
    this.world.resize(view);
  }

  resetCelebration(): void {
    this.fireworks.reset();
  }

  celebrate(dt: number): void {
    if (this.calmMotion) return;
    this.fireworks.draw(this.ctx, dt, this.view);
    this.shown = null;
  }

  draw(scene: Scene): void {
    const { ctx, view, calmMotion } = this;

    // The canvas can change size without a window resize: Safari may run the
    // script before the stylesheet applies, and its toolbars come and go.
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth !== view.width || clientHeight !== view.height) this.resize();

    this.world.draw(scene, view);

    // The overlay is as large as the screen, so it is only drawn when it changes.
    const flat = describeOverlay(scene);
    if (flat !== null && flat === this.shown) return;
    this.shown = flat;
    ctx.clearRect(0, 0, view.width, view.height);
    if (!calmMotion && streaks(scene) > 0) {
      drawSpeedLines(ctx, streaks(scene), scene.elapsed, view);
    }
    if (scene.inRace) {
      drawMiniMap(ctx, scene.player, scene.nextCheckpoint, view);
    }
    if (scene.penaltyAnim > 0 && scene.racing)
      drawPenalty(ctx, scene.penaltyAnim, view, calmMotion);
    if (scene.markerAnim > 0 && scene.racing)
      drawMarkerBonus(ctx, scene.markerAnim, view, calmMotion);
    if (scene.cashAnim > 0 && scene.racing)
      drawCash(ctx, scene.cashPop, scene.cashAnim, view, calmMotion);
    if (scene.featAnim > 0 && scene.racing)
      drawFeat(ctx, scene.feat, scene.featAnim, view, calmMotion);
    if (scene.combo.count > 1 && scene.racing) drawCombo(ctx, scene.combo, view);
    if (scene.flash > 0) drawCheckpoint(ctx, scene.checkpointBonus, view);
    if (scene.paused && !TOUCH_SCREEN) drawPauseHint(ctx, view);
  }
}
