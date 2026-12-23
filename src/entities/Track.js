const TRACK_SPEC = [
  [60, 0], [80, 3], [40, 0], [90, -4], [50, 0],
  [60, 5], [60, -5], [40, 0], [120, 2], [60, -3],
];

export class Track {
  constructor(spec = TRACK_SPEC) {
    this.segments = [];
    for (const [count, curve] of spec) {
      for (let i = 0; i < count; i++) {
        this.segments.push(curve * Math.sin((Math.PI * i) / count));
      }
    }
  }

  curveAt(index) {
    return this.segments[index % this.segments.length];
  }
}
