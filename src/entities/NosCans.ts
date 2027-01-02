import { defaultRandom, type Random } from '../utils/random';
import { inCoinRow } from './Coins';
import { LANES } from './traffic/lanes';

export interface NosCan {
  /** Distance along the road, and sideways position in road half-widths. */
  readonly z: number;
  readonly x: number;
}

const FIRST = 30_000;
/** The least and the most road between two cans. */
const NEAREST = 45_000;
const FARTHEST = 95_000;
/** How far beside a can the middle of the car can pass and still take it. */
const REACH = 0.33;

/** Nitrous cans, here and there on the road. Every race lays them out differently. */
export class NosCans {
  private cans: NosCan[] = [];
  private taken = new Set<NosCan>();

  constructor(private readonly random: Random = defaultRandom) {}

  reset(): void {
    this.cans = [];
    this.taken.clear();
  }

  /** Takes the cans the car drove over and returns how many. */
  collect(from: number, to: number, x: number): number {
    let count = 0;
    for (const can of this.onRoad(from, to)) {
      if (Math.abs(can.x - x) > REACH) continue;
      this.taken.add(can);
      count++;
    }
    return count;
  }

  /** The cans still lying on a stretch of road. */
  onRoad(from: number, to: number): NosCan[] {
    this.layUpTo(to);
    return this.cans.filter((can) => can.z >= from && can.z < to && !this.taken.has(can));
  }

  private layUpTo(end: number): void {
    let last = this.cans.at(-1)?.z ?? 0;
    while (last < end) {
      const gap = this.cans.length ? NEAREST + this.random() * (FARTHEST - NEAREST) : FIRST;
      let z = last + gap;
      // Not in the middle of a row of coins.
      while (inCoinRow(z)) z += 2000;
      const x = LANES[Math.floor(this.random() * LANES.length)] ?? 0;
      this.cans.push({ z, x });
      last = z;
    }
  }
}
