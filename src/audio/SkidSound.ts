import { glide } from './param';

/** Tyres sliding over the road: two narrow bands of the noise that waver a little. */
export class SkidSound {
  private readonly output: GainNode;
  private sliding = false;

  constructor(
    private readonly ctx: AudioContext,
    noise: AudioNode,
  ) {
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    const waver = ctx.createOscillator();
    waver.frequency.value = 7;
    const depth = ctx.createGain();
    depth.gain.value = 45;
    waver.connect(depth);
    waver.start();
    for (const pitch of [820, 1240]) {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = pitch;
      band.Q.value = 14;
      depth.connect(band.frequency);
      noise.connect(band).connect(this.output);
    }
    this.output.connect(ctx.destination);
  }

  update(sliding: boolean): void {
    if (sliding === this.sliding) return;
    this.sliding = sliding;
    glide(this.ctx, this.output.gain, sliding ? 0.5 : 0);
  }

  silence(): void {
    this.sliding = false;
    glide(this.ctx, this.output.gain, 0);
  }
}
