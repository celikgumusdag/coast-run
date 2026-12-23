function shadeHex(hex, amount) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

export function poly(ctx, color, ...pts) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.fill();
}

export function box(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawCar(ctx, cx, by, w, color, { brake = false, isPlayer = false, steerTilt = 0, speedRatio = 0 } = {}) {
  const h = w * 0.62;
  const roll = isPlayer ? steerTilt * 0.065 : 0;

  ctx.save();
  ctx.translate(cx, by);
  if (roll) ctx.rotate(roll);

  box(ctx, '#0005', -w * 0.6, -h * 0.06, w * 1.2, h * 0.16);
  for (const sx of [-0.54, 0.34]) {
    box(ctx, '#141522', w * sx, -h * 0.34, w * 0.2, h * 0.34);
    box(ctx, '#383b54', w * (sx + 0.04), -h * 0.26, w * 0.12, h * 0.16);
  }

  box(ctx, '#10111c', -w * 0.38, -h * 0.22, w * 0.76, h * 0.14);
  if (isPlayer && speedRatio > 0.35) {
    box(ctx, '#ff9f1c', -w * 0.32, -h * 0.17, w * 0.09, h * 0.08);
    box(ctx, '#ff9f1c', w * 0.23, -h * 0.17, w * 0.09, h * 0.08);
  }

  box(ctx, shadeHex(color, -26), -w * 0.54, -h * 0.54, w * 1.08, h * 0.28);
  box(ctx, color, -w * 0.5, -h * 0.72, w, h * 0.36);
  box(ctx, '#fff6e9cc', -w * 0.14, -h * 0.72, w * 0.08, h * 0.36);
  box(ctx, '#fff6e9cc', w * 0.06, -h * 0.72, w * 0.08, h * 0.36);

  poly(ctx, shadeHex(color, 18), -w * 0.36, -h * 0.72, -w * 0.25, -h * 1.06, w * 0.25, -h * 1.06, w * 0.36, -h * 0.72);
  poly(ctx, '#1c2548', -w * 0.3, -h * 0.75, -w * 0.21, -h * 0.99, w * 0.21, -h * 0.99, w * 0.3, -h * 0.75);
  poly(ctx, '#fff6e955', -w * 0.16, -h * 0.98, -w * 0.11, -h * 0.98, -w * 0.18, -h * 0.76, -w * 0.25, -h * 0.76);

  if (isPlayer) {
    box(ctx, shadeHex(color, -35), -w * 0.49, -h * 1.12, w * 0.98, h * 0.09);
    box(ctx, '#141522', -w * 0.38, -h * 1.04, w * 0.07, h * 0.16);
    box(ctx, '#141522', w * 0.31, -h * 1.04, w * 0.07, h * 0.16);
  }

  const lamp = brake ? '#ff2a2a' : '#9b1c31';
  box(ctx, lamp, -w * 0.46, -h * 0.58, w * 0.24, h * 0.15);
  box(ctx, lamp, w * 0.22, -h * 0.58, w * 0.24, h * 0.15);
  if (brake) {
    ctx.globalAlpha = 0.45;
    box(ctx, '#ff2a2a', -w * 0.52, -h * 0.62, w * 0.32, h * 0.22);
    box(ctx, '#ff2a2a', w * 0.2, -h * 0.62, w * 0.32, h * 0.22);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function createPalmSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 500;
  const t = canvas.getContext('2d');

  const dot = (c, px, py, rx, ry) => {
    t.fillStyle = c;
    t.beginPath();
    t.ellipse(px, py, rx, ry, 0, 0, 7);
    t.fill();
  };
  const q = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;

  for (let i = 0; i <= 34; i++) {
    const u = i / 34;
    const px = q(200, 192, 232, u);
    const py = q(490, 330, 170, u);
    const r = 19 - u * 9 + (i ? 0 : 7);
    dot('#4a3024', px, py + 3, r, 8);
    dot(i % 2 ? '#7d573b' : '#94694a', px, py, r, 7);
    dot('#b98d63', px + r * 0.4, py - 1, r * 0.35, 4);
  }

  const frond = (ex, ey, my, dark, light) => {
    const sx = 232, sy = 168, cx = sx + (ex - sx) * 0.45, cy = my;
    t.lineCap = 'round';
    for (let u = 0.06; u < 1; u += 0.028) {
      const px = q(sx, cx, ex, u);
      const py = q(sy, cy, ey, u);
      const len = 14 + 52 * Math.sin(Math.PI * u);
      const dx = 2 * (1 - u) * (cx - sx) + 2 * u * (ex - cx);
      const dy = 2 * (1 - u) * (cy - sy) + 2 * u * (ey - cy);
      const d = Math.hypot(dx, dy);
      for (const s of [-1, 1]) {
        t.strokeStyle = s < 0 ? dark : light;
        t.lineWidth = 5;
        t.beginPath();
        t.moveTo(px, py);
        t.quadraticCurveTo(
          px + ((dx / d) * 0.6 - (s * dy) / d * 0.6) * len,
          py + ((dy / d) * 0.6 + (s * dx) / d * 0.6) * len,
          px + ((dx / d) * 0.8 - (s * dy) / d * 0.6) * len,
          py + ((dy / d) * 0.8 + (s * dx) / d * 0.6) * len + len * 0.45
        );
        t.stroke();
      }
    }
    t.strokeStyle = '#8a9a3c';
    t.lineWidth = 4;
    t.beginPath();
    t.moveTo(sx, sy);
    t.quadraticCurveTo(cx, cy, ex, ey);
    t.stroke();
  };

  frond(80, 120, 20, '#173f2a', '#245436');
  frond(380, 110, 15, '#173f2a', '#245436');
  frond(215, 45, 70, '#1b4a2e', '#2b603a');
  frond(48, 235, 60, '#1f5a32', '#33773d');
  frond(408, 230, 55, '#1f5a32', '#33773d');
  frond(115, 75, 45, '#27692f', '#47913c');
  frond(340, 60, 40, '#27692f', '#47913c');
  frond(105, 285, 115, '#2c7034', '#58a241');
  frond(358, 290, 115, '#2c7034', '#58a241');

  for (const [px, py] of [[218, 183], [246, 184], [232, 196]]) {
    dot('#5a3a1e', px, py, 13, 14);
    dot('#96683a', px + 4, py - 4, 5, 5);
  }
  return canvas;
}
