import { defaultRandom, type Random } from '../utils/random';
import { LANES } from './traffic/lanes';

export interface Coin {
  /** Distance along the road, and sideways position in road half-widths. */
  readonly z: number;
  readonly x: number;
}

const ROW = 5;
const SPACING = 1800;
const FIRST = 20_000;
/** From the start of one row to the next. */
const ROW_GAP = 40_000;
/** How far beside a coin the middle of the car can pass and still take it. */
const REACH = 0.33;

/** Whether a place on the road is taken by, or close to, a row of coins. */
export function inCoinRow(z: number): boolean {
  const along = (((z - FIRST) % ROW_GAP) + ROW_GAP) % ROW_GAP;
  return along < ROW * SPACING || along > ROW_GAP - SPACING;
}

/** Rows of coins, each in one lane. Every race lays them out differently. */
export class Coins {
  private lanes: number[] = [];
  private taken = new Set<number>();

  constructor(private readonly random: Random = defaultRandom) {}

  reset(): void {
    this.lanes = [];
    this.taken.clear();
  }

  /** Takes the coins the car drove over and returns how many. */
  collect(from: number, to: number, x: number): number {
    let count = 0;
    for (const [index, coin] of this.between(from, to)) {
      if (Math.abs(coin.x - x) > REACH) continue;
      this.taken.add(index);
      count++;
    }
    return count;
  }

  /** The coins still lying on a stretch of road. */
  onRoad(from: number, to: number): Coin[] {
    return this.between(from, to).map(([, coin]) => coin);
  }

  private between(from: number, to: number): [index: number, coin: Coin][] {
    const found: [number, Coin][] = [];
    const firstRow = Math.max(0, Math.floor((from - FIRST) / ROW_GAP));
    for (let row = firstRow; FIRST + row * ROW_GAP < to; row++) {
      for (let i = 0; i < ROW; i++) {
        const z = FIRST + row * ROW_GAP + i * SPACING;
        const index = row * ROW + i;
        if (z >= from && z < to && !this.taken.has(index)) {
          found.push([index, { z, x: this.laneOf(row) }]);
        }
      }
    }
    return found;
  }

  private laneOf(row: number): number {
    while (this.lanes.length <= row) {
      this.lanes.push(LANES[Math.floor(this.random() * LANES.length)] ?? 0);
    }
    return this.lanes[row] ?? 0;
  }
}
