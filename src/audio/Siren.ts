import { glide } from './param';

/** Police wail: a slow sweep up and down. */
export class Siren {
  private readonly output: GainNode;

  constructor(private readonly ctx: AudioContext) {
    const tone = ctx.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = 960;
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.45;
    const range = ctx.createGain();
    range.gain.value = 330;
    sweep.connect(range).connect(tone.frequency);
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    tone.connect(this.output).connect(ctx.destination);
    tone.start();
    sweep.start();
  }

  set on(value: boolean) {
    glide(this.ctx, this.output.gain, value ? 0.05 : 0);
  }
}
