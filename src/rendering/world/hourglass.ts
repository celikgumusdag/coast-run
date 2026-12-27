/** The time bonus: an hourglass on a white medallion, drawn on a square canvas. */
export function drawHourglass(g: CanvasRenderingContext2D, size: number): void {
  const r = size * 0.4;
  g.translate(size / 2, size / 2);

  g.shadowColor = '#35d0a0';
  g.shadowBlur = size * 0.08;
  g.fillStyle = '#fff';
  g.strokeStyle = '#35d0a0';
  g.lineWidth = r * 0.14;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.shadowBlur = 0;

  const [w, h] = [r * 0.42, r * 0.56];
  const triangle = (...points: [number, number][]) => {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.fill();
  };
  // Sand: what is left on top, and the pile below.
  g.fillStyle = '#f5b301';
  triangle([-w * 0.55, -h * 0.45], [w * 0.55, -h * 0.45], [0, -h * 0.04]);
  triangle([-w * 0.8, h * 0.9], [0, h * 0.35], [w * 0.8, h * 0.9]);
  g.fillRect(-r * 0.025, -h * 0.05, r * 0.05, h * 0.6);

  // Glass and the two caps.
  g.strokeStyle = '#1f9d75';
  g.lineWidth = r * 0.08;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(side * w, -h);
    g.bezierCurveTo(side * w, -h * 0.4, side * w * 0.12, -h * 0.2, side * w * 0.12, 0);
    g.bezierCurveTo(side * w * 0.12, h * 0.2, side * w, h * 0.4, side * w, h);
  }
  g.stroke();
  g.lineWidth = r * 0.14;
  g.beginPath();
  for (const cap of [-h, h]) {
    g.moveTo(-w * 1.2, cap);
    g.lineTo(w * 1.2, cap);
  }
  g.stroke();
}
