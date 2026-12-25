import { defaultRandom, type Random } from '../utils/random';
import { box } from './canvas';
import type { Viewport } from './Scene';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

/** Fireworks and confetti for a finished race. */
export class Fireworks {
  private sparks: Spark[] = [];
  private fuse = 0;

  constructor(private readonly random: Random = defaultRandom) {}

  reset(): void {
    this.sparks = [];
    this.fuse = 0;
  }

  draw(ctx: CanvasRenderingContext2D, dt: number, { width, height }: Viewport): void {
    const { random } = this;
    const hue = () => `hsl(${random() * 360}, 100%, 65%)`;

    this.fuse -= dt;
    if (this.fuse <= 0) {
      this.fuse = 0.35;
      const x = width * (0.1 + random() * 0.8);
      const y = height * (0.08 + random() * 0.45);
      const color = hue();
      for (let i = 0; i < 60; i++) {
        const angle = (i / 60) * 6.283;
        const v = 50 + random() * 170;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v,
          life: 1 + random() * 0.6,
          color,
          size: 4,
        });
      }
    }

    if (random() < 0.5) {
      this.sparks.push({
        x: random() * width,
        y: -10,
        vx: random() * 40 - 20,
        vy: 90 + random() * 70,
        life: 7,
        color: hue(),
        size: 8,
      });
    }

    this.sparks = this.sparks.filter((spark) => {
      spark.life -= dt;
      return spark.life > 0;
    });
    for (const spark of this.sparks) {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      if (spark.size < 5) spark.vy += 90 * dt;
      ctx.globalAlpha = Math.min(1, spark.life);
      box(ctx, spark.color, spark.x, spark.y, spark.size, spark.size);
    }
    ctx.globalAlpha = 1;
  }
}
