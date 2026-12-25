/** Seconds ticking down to something; reports each change in whole seconds. */
export class Countdown {
  private remaining = 0;

  constructor(private readonly onChange: (wholeSeconds: number) => void) {}

  start(seconds: number): void {
    this.set(seconds);
  }

  cancel(): void {
    this.set(0);
  }

  /** Returns true on the step in which the countdown runs out. */
  tick(dt: number): boolean {
    if (this.remaining <= 0) return false;
    this.set(Math.max(0, this.remaining - dt));
    return this.remaining === 0;
  }

  private set(seconds: number): void {
    this.remaining = seconds;
    this.onChange(Math.ceil(seconds));
  }
}
