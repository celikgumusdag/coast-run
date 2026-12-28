import { COMBO_BONUS, COMBO_SECONDS, COMBO_STEP, COMBO_TOP } from '../config/money';

/** Drifts and close passes shortly after each other are worth more and more. */
export class Combo {
  count = 0;
  /** Seconds left to go on with it. */
  left = 0;
  /** The longest one of this race. */
  best = 0;

  /** The clock of the combo stands still during a drift, which is on its way to be the next part. */
  tick(dt: number, drifting: boolean): void {
    if (!drifting) this.left = Math.max(0, this.left - dt);
    if (this.left === 0) this.count = 0;
  }

  /** Adds a feat worth `base` dollars and returns what it pays as part of the combo. */
  add(base: number): { pay: number; bonus: number } {
    this.count++;
    this.left = COMBO_SECONDS;
    this.best = Math.max(this.best, this.count);
    const pay = Math.round(base * Math.min(COMBO_TOP, 1 + COMBO_STEP * (this.count - 1)));
    return { pay, bonus: bonusFor(this.count) };
  }

  /** A crash ends it. */
  stop(): void {
    this.count = 0;
    this.left = 0;
  }
}

/** The big rewards at 3, 5 and 10, and after that at every fifth. */
function bonusFor(count: number): number {
  if (count > 10 && count % 5 === 0) return COMBO_BONUS[10];
  return COMBO_BONUS[count as keyof typeof COMBO_BONUS] ?? 0;
}
