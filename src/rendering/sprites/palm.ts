/** Paints the palm tree once; the road layer scales copies of it. */
export function createPalmSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 500;
  const t = canvas.getContext('2d') as CanvasRenderingContext2D;

  const dot = (c: string, px: number, py: number, rx: number, ry: number) => {
    t.fillStyle = c;
    t.beginPath();
    t.ellipse(px, py, rx, ry, 0, 0, 7);
    t.fill();
  };
  const q = (a: number, b: number, c: number, u: number) =>
    (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;

  for (let i = 0; i <= 34; i++) {
    const u = i / 34;
    const px = q(200, 192, 232, u);
    const py = q(490, 330, 170, u);
    const r = 19 - u * 9 + (i ? 0 : 7);
    dot('#4a3024', px, py + 3, r, 8);
    dot(i % 2 ? '#7d573b' : '#94694a', px, py, r, 7);
    dot('#b98d63', px + r * 0.4, py - 1, r * 0.35, 4);
  }

  const frond = (ex: number, ey: number, my: number, dark: string, light: string) => {
    const sx = 232,
      sy = 168,
      cx = sx + (ex - sx) * 0.45,
      cy = my;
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
          px + ((dx / d) * 0.6 - ((s * dy) / d) * 0.6) * len,
          py + ((dy / d) * 0.6 + ((s * dx) / d) * 0.6) * len,
          px + ((dx / d) * 0.8 - ((s * dy) / d) * 0.6) * len,
          py + ((dy / d) * 0.8 + ((s * dx) / d) * 0.6) * len + len * 0.45,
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

  const coconuts: [number, number][] = [
    [218, 183],
    [246, 184],
    [232, 196],
  ];
  for (const [px, py] of coconuts) {
    dot('#5a3a1e', px, py, 13, 14);
    dot('#96683a', px + 4, py - 4, 5, 5);
  }
  return canvas;
}
