/** [number of segments, peak curvature] */
export type Bend = readonly [count: number, curve: number];

const TRACK_SPEC: readonly Bend[] = [
  [60, 0],
  [80, 3],
  [40, 0],
  [90, -4],
  [50, 0],
  [60, 5],
  [60, -5],
  [40, 0],
  [120, 2],
  [60, -3],
];

/** A looping road, stored as one curvature value per segment. */
export class Track {
  private readonly segments: number[];

  constructor(spec: readonly Bend[] = TRACK_SPEC) {
    this.segments = spec.flatMap(([count, curve]) =>
      Array.from({ length: count }, (_, i) => curve * Math.sin((Math.PI * i) / count)),
    );
  }

  curveAt(index: number): number {
    return this.segments[index % this.segments.length] ?? 0;
  }
}
