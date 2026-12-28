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

/** A sample is this many pictures, or on a slow device this many milliseconds. */
const SAMPLE = 45;
const SAMPLE_TIME = 1000;
/** Slower than about 42 pictures a second is not smooth. */
const TOO_SLOW = 24;

/** Starts with the best picture and steps down on a device that cannot keep up. */
export class Quality {
  /** The device has kept up for a while, or there is nothing left to leave out. */
  settled = false;
  private index = LEVELS.length - 1;
  private last = 0;
  private total = 0;
  private slow = 0;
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
    if (took > TOO_SLOW) this.slow++;
    if (this.count < SAMPLE && this.total < SAMPLE_TIME) return false;
    // Most pictures, not the average: one long hitch says little about the rest.
    const slow = this.slow > this.count / 2;
    this.count = 0;
    this.total = 0;
    this.slow = 0;
    this.settled = !slow || this.index === 0;
    if (this.settled) return false;
    this.index--;
    this.count = -10;
    return true;
  }

  /** Call instead of `measure` while pictures are left out on purpose. */
  rest(now: number): void {
    this.last = now;
  }
}
