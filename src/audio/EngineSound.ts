import { glide } from './param';
import type { Voice } from './voices';

/** Two oscillators through a filter, with optional chug and whistle; reshaped per car. */
export class EngineSound {
  private voice: Voice | null = null;
  private readonly output: GainNode;
  private readonly pulse: GainNode;
  private readonly filter: BiquadFilterNode;
  private readonly low: OscillatorNode;
  private readonly high: OscillatorNode;
  private readonly chug: OscillatorNode;
  private readonly chugDepth: GainNode;
  private readonly whistle: OscillatorNode;
  private readonly whistleGain: GainNode;
  private rasp: GainNode | null = null;

  constructor(private readonly ctx: AudioContext) {
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    this.output.connect(ctx.destination);
    // The chug oscillator pulses this stage, for lumpy or putt-putt engines.
    this.pulse = ctx.createGain();
    this.pulse.connect(this.output);
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.connect(this.pulse);

    this.low = ctx.createOscillator();
    this.high = ctx.createOscillator();
    this.low.connect(this.filter);
    this.high.connect(this.filter);

    this.chug = ctx.createOscillator();
    this.chug.type = 'square';
    this.chugDepth = ctx.createGain();
    this.chug.connect(this.chugDepth).connect(this.pulse.gain);

    this.whistle = ctx.createOscillator();
    this.whistleGain = ctx.createGain();
    this.whistleGain.gain.value = 0;
    this.whistle.connect(this.whistleGain).connect(this.output);

    for (const osc of [this.low, this.high, this.chug, this.whistle]) osc.start();
  }

  /** Mixes looping noise into the engine, for cars that rasp. */
  addRasp(noise: AudioNode): void {
    this.rasp = this.ctx.createGain();
    this.rasp.gain.value = 0;
    noise.connect(this.rasp).connect(this.filter);
  }

  update(voice: Voice, ratio: number, gas: boolean): void {
    if (voice !== this.voice) this.tune(voice);

    // Pitch climbs through each gear, then drops on the shift.
    const scaled = Math.min(ratio * voice.gears, voice.gears - 0.001);
    const gear = Math.floor(scaled);
    const rpm = scaled - gear;
    const pitch = voice.base * (1 + gear * 0.18) + rpm * voice.rev;

    this.set(this.low.frequency, pitch);
    this.set(this.high.frequency, pitch * voice.ratio);
    this.set(this.filter.frequency, voice.cut[0] + ratio * voice.cut[1] + (gas ? 400 : 0));
    this.set(this.output.gain, ((gas ? 0.11 : 0.06) + ratio * 0.04) * voice.volume);
    if (voice.chug) this.set(this.chug.frequency, voice.chug[0] + ratio * voice.chug[1]);
    if (voice.whistle) {
      this.set(this.whistle.frequency, voice.whistle[0] + ratio * voice.whistle[1]);
      this.set(this.whistleGain.gain, voice.whistle[2] * ratio);
    }
  }

  silence(): void {
    this.set(this.output.gain, 0);
  }

  private tune(voice: Voice): void {
    this.voice = voice;
    [this.low.type, this.high.type] = voice.wave;
    const depth = voice.chug ? voice.chug[2] : 0;
    this.pulse.gain.value = 1 - depth / 2;
    this.chugDepth.gain.value = depth / 2;
    if (this.rasp) this.rasp.gain.value = voice.noise ?? 0;
    this.whistleGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.whistleGain.gain.value = 0;
  }

  private set(param: AudioParam, value: number): void {
    glide(this.ctx, param, value);
  }
}
