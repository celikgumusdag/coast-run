/** Calls `step` once per animation frame with the seconds since the previous one. */
export class GameLoop {
  private last = 0;

  constructor(private readonly step: (dt: number) => void) {}

  start(): void {
    requestAnimationFrame(this.frame);
  }

  private readonly frame = (timestamp: number): void => {
    // Capped, so a background tab doesn't jump the race forward on return.
    const dt = Math.min(0.05, (timestamp - this.last) / 1000);
    this.last = timestamp;
    this.step(dt);
    requestAnimationFrame(this.frame);
  };
}
