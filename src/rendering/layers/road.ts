import { CHECKPOINT_DIST, CONFIG, FINISH_DIST } from '../../config/game';
import { box, hash, poly } from '../canvas';
import type { Point, Scene, Viewport } from '../Scene';
import { createPalmSprite } from '../sprites/palm';
import { drawMarker, type MarkerSpot } from './marker';
import { drawGrass, drawPalm } from './scenery';
import { drawSegmentTraffic } from './traffic';

/** The road from the horizon to the camera, with everything standing on it. */
export class RoadLayer {
  private readonly palm = createPalmSprite();

  constructor(private readonly calmMotion: boolean) {}

  draw(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    points: readonly Point[],
    view: Viewport,
  ): void {
    const base = (scene.player.pos / CONFIG.SEG) | 0;
    let marker: MarkerSpot | null = null;

    // Far to near, so closer things paint over distant ones.
    for (let n = CONFIG.DRAW - 1; n > 0; n--) {
      const a = points[n] as Point;
      const b = points[n + 1] as Point;
      const segment = base + n;

      this.drawGround(ctx, a, b, segment, n, view.width);
      if (n < 55) drawGrass(ctx, a, b, segment, view.width);
      marker = this.drawSurface(ctx, scene, a, b, segment) ?? marker;
      if (segment % 10 === 0) {
        const side = segment % 20 ? 1 : -1;
        const x = a.x + a.w * side * (1.55 + hash(segment) * 0.3);
        drawPalm(ctx, this.palm, x, a.y, a.w * (1.1 + hash(segment + 1) * 0.35), side);
      }
      for (const cars of [scene.traffic.cars, scene.traffic.passed]) {
        drawSegmentTraffic(ctx, cars, a, b, segment, view, this.calmMotion);
      }
    }

    // Drawn after the road loop so nearer road strips don't paint over it.
    if (marker) drawMarker(ctx, marker);
  }

  private drawGround(
    ctx: CanvasRenderingContext2D,
    a: Point,
    b: Point,
    segment: number,
    n: number,
    width: number,
  ): void {
    const lit = ((segment / 3) | 0) % 2 ? 0 : 6;
    const far = n / CONFIG.DRAW;
    const color = `rgb(${62 + lit + far * 80},${122 + lit - far * 10},${48 + far * 55})`;
    box(ctx, color, 0, b.y, width, a.y - b.y + 1);
  }

  /** Asphalt and paint. Returns where the hourglass goes, if it is on this segment. */
  private drawSurface(
    ctx: CanvasRenderingContext2D,
    scene: Scene,
    a: Point,
    b: Point,
    segment: number,
  ): MarkerSpot | null {
    const alt = ((segment / 3) | 0) % 2;
    const start = segment * CONFIG.SEG;
    /** A band across the segment from `l` to `r`, in road half-widths. */
    const strip = (color: string, l: number, r: number) =>
      poly(
        ctx,
        color,
        a.x + a.w * l,
        a.y + 1,
        a.x + a.w * r,
        a.y + 1,
        b.x + b.w * r,
        b.y,
        b.x + b.w * l,
        b.y,
      );
    let marker: MarkerSpot | null = null;

    strip(alt ? '#e8505b' : '#fff6e9', -1.12, 1.12);
    strip(alt ? '#4b4b5c' : '#515163', -1, 1);
    if (alt) {
      strip('#fff6e9', -0.345, -0.315);
      strip('#fff6e9', 0.315, 0.345);
    }

    // Checkpoint line.
    if (start > CHECKPOINT_DIST / 2 && start % CHECKPOINT_DIST < CONFIG.SEG * 4)
      strip('#ffd23f', -1, 1);

    // Time marker: a painted pad in the middle lane with a sign above it.
    const markerAt = start - scene.nextMarker;
    if (
      !scene.toddler &&
      scene.nextMarker < FINISH_DIST &&
      markerAt >= 0 &&
      markerAt < CONFIG.SEG * 6
    ) {
      strip('#35d0a0', -CONFIG.MARKER_HALF_WIDTH, CONFIG.MARKER_HALF_WIDTH);
      if (markerAt < CONFIG.SEG) marker = { x: a.x, y: a.y, r: a.w * 0.38 };
    }

    // Chequered finish.
    if (start >= scene.finish && start < scene.finish + CONFIG.SEG * 6) {
      for (let k = 0; k < 8; k++) {
        strip((k + ((segment / 3) | 0)) % 2 ? '#17172b' : '#fff', -1 + k / 4, -0.75 + k / 4);
      }
    }
    return marker;
  }
}
