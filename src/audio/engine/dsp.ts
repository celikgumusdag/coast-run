/** Small building blocks of the engine model. They run per sample, so they stay plain. */

/** Repeatable white noise between -1 and 1. */
export class Noise {
  constructor(private seed = 1) {}

  next(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return this.seed / 2147483648;
  }
}

/** One-pole lowpass. */
export class Smooth {
  private y = 0;
  private a = 1;

  constructor(
    private readonly sampleRate: number,
    hz: number,
  ) {
    this.tune(hz);
  }

  tune(hz: number): void {
    this.a = 1 - Math.exp((-2 * Math.PI * hz) / this.sampleRate);
  }

  next(x: number): number {
    this.y += this.a * (x - this.y);
    return this.y;
  }
}

/** Two-pole bandpass with 0 dB at its centre: one resonance of a pipe, a box or a piece of metal. */
export class Resonance {
  private b = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  constructor(
    private readonly sampleRate: number,
    hz: number,
    q: number,
  ) {
    this.tune(hz, q);
  }

  tune(hz: number, q: number): void {
    const w = (2 * Math.PI * Math.min(hz, this.sampleRate * 0.45)) / this.sampleRate;
    const alpha = Math.sin(w) / (2 * q);
    this.b = alpha / (1 + alpha);
    this.a1 = (-2 * Math.cos(w)) / (1 + alpha);
    this.a2 = (1 - alpha) / (1 + alpha);
  }

  next(x: number): number {
    const y = this.b * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Speed of sound in hot exhaust gas (m/s); it is about 340 in cool air. */
const HOT_GAS = 520;

/**
 * An exhaust pipe as a digital waveguide: a pulse runs to the open end, where part of it
 * turns around upside down and part of it, duller with every trip, comes back for more.
 */
export class Pipe {
  private readonly line: Float32Array;
  private readonly loss: Smooth;
  private at = 0;

  constructor(
    sampleRate: number,
    meters: number,
    private readonly reflection: number,
    lossHz: number,
  ) {
    this.line = new Float32Array(Math.max(2, Math.round((2 * meters * sampleRate) / HOT_GAS)));
    this.loss = new Smooth(sampleRate, lossHz);
  }

  next(x: number): number {
    const y = x - this.reflection * this.loss.next(this.line[this.at] ?? 0);
    this.line[this.at] = y;
    this.at = (this.at + 1) % this.line.length;
    return y;
  }
}
