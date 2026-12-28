import { glide } from './param';

/** Nitrous: gas rushing out, a wide band of the noise that climbs while it burns. */
export class NosSound {
  private readonly filter: BiquadFilterNode;
  private readonly output: GainNode;
  private burning = false;

  constructor(
    private readonly ctx: AudioContext,
    noise: AudioNode,
  ) {
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'bandpass';
    this.filter.Q.value = 0.9;
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    noise.connect(this.filter).connect(this.output).connect(ctx.destination);
  }

  update(burning: boolean): void {
    if (burning === this.burning) return;
    this.burning = burning;
    const now = this.ctx.currentTime;
    this.filter.frequency.cancelScheduledValues(now);
    if (burning) {
      this.filter.frequency.setValueAtTime(700, now);
      this.filter.frequency.exponentialRampToValueAtTime(4200, now + 1.6);
    }
    glide(this.ctx, this.output.gain, burning ? 0.26 : 0);
  }

  silence(): void {
    this.burning = false;
    glide(this.ctx, this.output.gain, 0);
  }
}
