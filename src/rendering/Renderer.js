import { CHECKPOINT_DIST, CONFIG, FINISH_DIST, PLAYER_Z } from '../config/game';
import { TOUCH_SCREEN } from '../config/device';
import { drawPlayerCar } from './Cars.js';
import { box, createPalmSprite, drawCar, poly } from './Sprites.js';

const hash = (n) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

export class Renderer {
  constructor(canvas, calmMotion = false) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.calmMotion = calmMotion;
    this.palmSprite = createPalmSprite();
    this.width = 0;
    this.height = 0;
    this.projectionWidth = 0;
    this.sparks = [];
    this.fuse = 0;
    this.resize();
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.projectionWidth = Math.min(this.width, this.height * 1.4);
  }

  resetCelebration() {
    this.sparks = [];
    this.fuse = 0;
  }

  drawPalm(px, by, s, side) {
    const h = s * 1.35;
    const w = h * 0.88;
    const ctx = this.ctx;
    ctx.fillStyle = '#0f2a1455';
    ctx.beginPath();
    ctx.ellipse(px, by, w * 0.2, h * 0.025, 0, 0, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(px, by);
    ctx.scale(side, 1);
    ctx.drawImage(this.palmSprite, -w * 0.455, -h * 0.98, w, h);
    ctx.restore();
  }

  draw(game) {
    const ctx = this.ctx;
    const { width: W, height: H, projectionWidth: PW } = this;
    const { player, track, traffic, state, elapsed, flash, nextCheckpoint } = game;

    const hz = H / 2;
    const base = (player.pos / CONFIG.SEG) | 0;
    const frac = (player.pos % CONFIG.SEG) / CONFIG.SEG;

    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#232558');
    sky.addColorStop(0.6, '#8a4f8f');
    sky.addColorStop(1, '#ff9b71');
    box(ctx, sky, 0, 0, W, hz);

    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(W * 0.68, hz, Math.min(W, H) * 0.13, Math.PI, 0);
    ctx.fill();

    box(ctx, '#1f6f8b', 0, hz, W, H - hz);

    ctx.save();
    if (player.shake > 0.5 && !this.calmMotion) {
      ctx.translate((Math.random() - 0.5) * player.shake, (Math.random() - 0.5) * player.shake);
    }

    const pts = [];
    let off = 0;
    let dx = -track.curveAt(base) * frac;

    for (let n = 1; n <= CONFIG.DRAW; n++) {
      const z = (n - frac) * CONFIG.SEG;
      const s = CONFIG.DEPTH / z;
      pts[n] = {
        s,
        y: hz + (s * CONFIG.CAM * H) / 2,
        x: W / 2 + (s * (off - player.x * CONFIG.ROAD) * PW) / 2,
        w: (s * CONFIG.ROAD * PW) / 2,
      };
      off += dx;
      dx += track.curveAt(base + n);
    }

    let marker = null;

    for (let n = CONFIG.DRAW - 1; n > 0; n--) {
      const a = pts[n];
      const b = pts[n + 1];
      const segIdx = base + n;
      const alt = ((segIdx / 3) | 0) % 2;
      const far = n / CONFIG.DRAW;
      const lit = alt ? 0 : 6;

      box(ctx, `rgb(${62 + lit + far * 80},${122 + lit - far * 10},${48 + far * 55})`, 0, b.y, W, a.y - b.y + 1);

      if (n < 55) {
        for (let k = 0; k < 14; k++) {
          const r = hash(segIdx * 31 + k);
          const t = hash(segIdx * 17 + k * 7);
          const mix = (p) => a[p] + (b[p] - a[p]) * t;
          const gx = mix('x') + mix('w') * (k % 2 ? 1 : -1) * (1.2 + r * r * 3.5);
          const gy = mix('y');
          const s = mix('w') * (0.03 + hash(segIdx + k * 13) * 0.045);
          if (gx < -s || gx > W + s) continue;
          poly(
            ctx,
            ['#2f6a2a', '#78ad3e', '#4f9436', '#a3b85a'][(r * 97) | 0 % 4],
            gx - s * 0.6, gy,
            gx - s * 0.7, gy - s * 0.8,
            gx - s * 0.15, gy - s * 0.3,
            gx + s * 0.1, gy - s * 1.2,
            gx + s * 0.2, gy - s * 0.3,
            gx + s * 0.8, gy - s * 0.7,
            gx + s * 0.6, gy
          );
        }
      }

      const strip = (c, l, r) =>
        poly(ctx, c, a.x + a.w * l, a.y + 1, a.x + a.w * r, a.y + 1, b.x + b.w * r, b.y, b.x + b.w * l, b.y);

      strip(alt ? '#e8505b' : '#fff6e9', -1.12, 1.12);
      strip(alt ? '#4b4b5c' : '#515163', -1, 1);
      if (alt) {
        strip('#fff6e9', -0.345, -0.315);
        strip('#fff6e9', 0.315, 0.345);
      }

      const cp = (segIdx * CONFIG.SEG) % CHECKPOINT_DIST;
      if (segIdx * CONFIG.SEG > CHECKPOINT_DIST / 2 && cp < CONFIG.SEG * 4) {
        strip('#ffd23f', -1, 1);
      }

      // Time marker: a painted pad in the middle lane with a sign above it.
      const markerAt = segIdx * CONFIG.SEG - game.nextMarker;
      if (!game.toddler && game.nextMarker < FINISH_DIST && markerAt >= 0 && markerAt < CONFIG.SEG * 6) {
        strip('#35d0a0', -CONFIG.MARKER_HALF_WIDTH, CONFIG.MARKER_HALF_WIDTH);
        if (markerAt < CONFIG.SEG) marker = { x: a.x, y: a.y, r: a.w * 0.38 };
      }

      if (segIdx * CONFIG.SEG >= game.finish && segIdx * CONFIG.SEG < game.finish + CONFIG.SEG * 6) {
        for (let k = 0; k < 8; k++) {
          strip((k + ((segIdx / 3) | 0)) % 2 ? '#17172b' : '#fff', -1 + k / 4, -0.75 + k / 4);
        }
      }

      if (segIdx % 10 === 0) {
        const side = segIdx % 20 ? 1 : -1;
        this.drawPalm(a.x + a.w * side * (1.55 + hash(segIdx) * 0.3), a.y, a.w * (1.1 + hash(segIdx + 1) * 0.35), side);
      }

      for (const c of traffic.cars) {
        if (((c.z / CONFIG.SEG) | 0) !== segIdx) continue;
        const t = (c.z % CONFIG.SEG) / CONFIG.SEG;
        const mix = (k) => a[k] + (b[k] - a[k]) * t;
        const carX = mix('x') + mix('w') * c.x;
        const carY = mix('y');
        const carWidth = mix('w') * 0.42;

        if (c.crash) {
          const progress = Math.min(1, c.crash.time / c.crash.duration);
          const scale = 1 - progress * 0.55;
          ctx.save();
          ctx.globalAlpha *= 1 - progress;
          ctx.translate(
            carX + c.crash.direction * PW * progress * 0.3,
            carY - H * progress * progress
          );
          if (!this.calmMotion) ctx.rotate(c.crash.direction * progress * Math.PI * 3);
          ctx.scale(scale, scale);
          drawCar(ctx, 0, 0, carWidth, c.color);
          ctx.restore();
        } else {
          drawCar(ctx, carX, carY, carWidth, c.color);
        }
      }
    }

    // Drawn after the road loop so nearer road strips don't paint over it.
    if (marker) this.drawMarker(marker);

    const me = ((CONFIG.DEPTH / PLAYER_Z) * CONFIG.ROAD * PW) / 2;
    const bob = state === 'race' && !this.calmMotion ? Math.sin(elapsed * 26) * (player.speed / CONFIG.MAX_SPEED) * 2.2 : 0;
    // On touch screens the car sits above the steering buttons when upright,
    // and between them when sideways.
    const bottomOffset = !game.touch || W > H ? 24 : game.toddler ? 160 : 140;

    drawPlayerCar(ctx, W / 2, H - bottomOffset + bob, me * 0.44, player.car.id, {
      brake: Boolean(game.braking),
      steerTilt: player.steerTilt,
      speedRatio: player.speed / CONFIG.MAX_SPEED,
    });

    ctx.restore();

    if (state !== 'menu' && !game.toddler) this.drawMiniMap(player, nextCheckpoint);

    if (game.penaltyAnim > 0 && state === 'race') this.drawPenalty(game.penaltyAnim);
    if (game.markerAnim > 0 && state === 'race') this.drawMarkerBonus(game.markerAnim);

    if (flash > 0) {
      ctx.fillStyle = '#ffd23f';
      ctx.textAlign = 'center';
      ctx.font = "34px 'Racing Sans One', Impact, sans-serif";
      ctx.fillText(game.toddler ? 'Checkpoint!' : `Checkpoint! +${CONFIG.CHECKPOINT_BONUS} s`, W / 2, H * 0.3);
    }

    if (state === 'pause' && !TOUCH_SCREEN) {
      ctx.fillStyle = '#fff6e9';
      ctx.textAlign = 'center';
      ctx.font = '28px system-ui, sans-serif';
      ctx.fillText('Paused. Press P or tap to resume.', W / 2, H * 0.4, W - 24);
    }
  }

  // Red flash and a rising "-1 s" after a crash; `life` runs from 1 to 0.
  drawPenalty(life) {
    const { ctx, width: W, height: H } = this;
    ctx.save();
    if (!this.calmMotion) {
      ctx.globalAlpha = Math.max(0, life - 0.6) * 0.9;
      box(ctx, '#ff2a2a', 0, 0, W, H);
    }
    ctx.globalAlpha = Math.min(1, life * 2);
    const y = H * 0.45 - (this.calmMotion ? 0 : (1 - life) * 60);
    ctx.textAlign = 'center';
    ctx.font = "64px 'Racing Sans One', Impact, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fff6e9';
    ctx.fillStyle = '#e3132c';
    const text = `-${CONFIG.CRASH_PENALTY} s`;
    ctx.strokeText(text, W / 2, y);
    ctx.fillText(text, W / 2, y);
    ctx.restore();
  }

  // Hourglass medallion floating above the time pad.
  drawMarker({ x, y, r }) {
    const { ctx } = this;
    if (r < 2) return;
    ctx.save();
    ctx.translate(x, y - r * 1.5);

    ctx.shadowColor = '#35d0a0';
    ctx.shadowBlur = r * 0.6;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#35d0a0';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    const w = r * 0.42;
    const h = r * 0.56;
    // Sand: what is left on top, and the pile below.
    poly(ctx, '#f5b301', -w * 0.55, -h * 0.45, w * 0.55, -h * 0.45, 0, -h * 0.04);
    poly(ctx, '#f5b301', -w * 0.8, h * 0.9, 0, h * 0.35, w * 0.8, h * 0.9);
    box(ctx, '#f5b301', -r * 0.025, -h * 0.05, r * 0.05, h * 0.6);

    // Glass and the two caps.
    ctx.strokeStyle = '#1f9d75';
    ctx.lineWidth = r * 0.08;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(side * w, -h);
      ctx.bezierCurveTo(side * w, -h * 0.4, side * w * 0.12, -h * 0.2, side * w * 0.12, 0);
      ctx.bezierCurveTo(side * w * 0.12, h * 0.2, side * w, h * 0.4, side * w, h);
    }
    ctx.stroke();
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    for (const cap of [-h, h]) {
      ctx.moveTo(-w * 1.2, cap);
      ctx.lineTo(w * 1.2, cap);
    }
    ctx.stroke();
    ctx.restore();
  }

  // A rising "+10 s" after picking up a marker; `life` runs from 1 to 0.
  drawMarkerBonus(life) {
    const { ctx, width: W, height: H } = this;
    ctx.save();
    ctx.globalAlpha = Math.min(1, life * 2);
    const y = H * 0.38 - (this.calmMotion ? 0 : (1 - life) * 60);
    ctx.textAlign = 'center';
    ctx.font = "54px 'Racing Sans One', Impact, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#17172b';
    ctx.fillStyle = '#35d0a0';
    const text = `+${CONFIG.MARKER_BONUS} s`;
    ctx.strokeText(text, W / 2, y);
    ctx.fillText(text, W / 2, y);
    ctx.restore();
  }

  drawMiniMap(player, nextCheckpoint) {
    const ctx = this.ctx;
    const h = Math.min(240, this.height * 0.42);
    const top = Math.max(108, this.height * 0.19);
    const cx = 44;
    const at = player.pos + PLAYER_Z;
    const y = (d) => top + h - 8 - (h - 16) * Math.min(1, d / FINISH_DIST);

    box(ctx, '#232558cc', 12, top - 24, 64, h + 64);
    box(ctx, '#fff6e955', cx - 3, y(FINISH_DIST), 6, y(0) - y(FINISH_DIST));
    box(ctx, '#fff6e9', cx - 3, y(at), 6, y(0) - y(at));

    for (let d = CHECKPOINT_DIST; d < FINISH_DIST; d += CHECKPOINT_DIST) {
      box(
        ctx,
        d === nextCheckpoint ? '#ffd23f' : d < nextCheckpoint ? '#47a06a' : '#fff6e9',
        cx - 13,
        y(d) - 3,
        26,
        d === nextCheckpoint ? 7 : 4
      );
    }

    for (let k = 0; k < 12; k++) {
      box(ctx, (k % 6 + ((k / 6) | 0)) % 2 ? '#17172b' : '#fff', cx - 15 + (k % 6) * 5, y(FINISH_DIST) - 5 + ((k / 6) | 0) * 5, 5, 5);
    }

    ctx.fillStyle = player.car.traffic;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, y(at), 7, 0, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff6e9';
    ctx.textAlign = 'center';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Finish', cx, top - 10);
    ctx.fillText(nextCheckpoint < FINISH_DIST ? 'Next in' : 'Finish in', cx, top + h + 14);
    ctx.fillText(`${(Math.max(0, nextCheckpoint - at) / CONFIG.METERS_PER_UNIT / 1000).toFixed(2)} km`, cx, top + h + 30);
  }

  celebrate(dt) {
    if (this.calmMotion) return;
    const ctx = this.ctx;
    const hue = () => `hsl(${Math.random() * 360}, 100%, 65%)`;

    if ((this.fuse -= dt) <= 0) {
      this.fuse = 0.35;
      const px = this.width * (0.1 + Math.random() * 0.8);
      const py = this.height * (0.08 + Math.random() * 0.45);
      const c = hue();
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * 6.283;
        const v = 50 + Math.random() * 170;
        this.sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 + Math.random() * 0.6, c, s: 4 });
      }
    }

    if (Math.random() < 0.5) {
      this.sparks.push({ x: Math.random() * this.width, y: -10, vx: Math.random() * 40 - 20, vy: 90 + Math.random() * 70, life: 7, c: hue(), s: 8 });
    }

    this.sparks = this.sparks.filter((p) => (p.life -= dt) > 0);
    for (const p of this.sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.s < 5) p.vy += 90 * dt;
      ctx.globalAlpha = Math.min(1, p.life);
      box(ctx, p.c, p.x, p.y, p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }
}
