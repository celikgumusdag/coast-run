/** How much the picture may cost. */
export interface Level {
  /** Most pixels to draw, before the browser scales the picture to the screen. */
  readonly pixels: number;
  readonly shadows: boolean;
  /** Bright things shine beyond their edges. */
  readonly bloom: boolean;
}

const LEVELS: readonly Level[] = [
  { pixels: 0.6e6, shadows: false, bloom: false },
  { pixels: 1.2e6, shadows: true, bloom: false },
  { pixels: 2.6e6, shadows: true, bloom: true },
];

const SAMPLE = 45;
/** Slower than about 42 pictures a second is not smooth. */
const TOO_SLOW = 24;

/** Starts with the best picture and steps down on a device that cannot keep up. */
export class Quality {
  private index = LEVELS.length - 1;
  private last = 0;
  private total = 0;
  private count = -30; // The first pictures also load everything.

  get level(): Level {
    return LEVELS[this.index] as Level;
  }

  /** Call once per picture. Returns true when the level has just changed. */
  measure(now: number): boolean {
    const took = now - this.last;
    this.last = now;
    // A pause of a second is a hidden tab, not a slow device.
    if (took > 1000 || took <= 0) return false;
    this.count++;
    if (this.count <= 0) return false;
    this.total += took;
    if (this.count < SAMPLE) return false;
    const slow = this.total / this.count > TOO_SLOW;
    this.count = 0;
    this.total = 0;
    if (!slow || this.index === 0) return false;
    this.index--;
    this.count = -10;
    return true;
  }
}
