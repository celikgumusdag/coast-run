import { glide } from './param';

/** Tyre screech: a narrow band of the noise. */
export class BrakeSound {
  private readonly filter: BiquadFilterNode;
  private readonly output: GainNode;

  constructor(
    private readonly ctx: AudioContext,
    noise: AudioNode,
  ) {
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'bandpass';
    this.filter.Q.value = 9;
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    noise.connect(this.filter).connect(this.output).connect(ctx.destination);
  }

  update(braking: boolean, ratio: number): void {
    const level = braking && ratio > 0.08 ? 0.05 + ratio * 0.2 : 0;
    glide(this.ctx, this.output.gain, level);
    glide(this.ctx, this.filter.frequency, 1400 + ratio * 1200);
  }

  silence(): void {
    glide(this.ctx, this.output.gain, 0);
  }
}
