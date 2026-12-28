import type { CarId } from '../rendering/cars';
import { exhaustResponse } from './engine/exhaustResponse';
import processorUrl from './engine/processor.ts?worker&url';
import { PROFILES } from './engine/profiles';
import { glide } from './param';

/** Seconds for the sound to fade before the engine stops working. */
const FADE = 0.3;
/** Leaves room for the peaks, and for nitrous and crashes. */
const HEADROOM = 0.85;

/** The engine model on the audio thread, heard through the car's exhaust system. */
export class EngineSound {
  private node: AudioWorkletNode | null = null;
  private readonly exhaust: ConvolverNode;
  private readonly output: GainNode;
  private car: CarId | null = null;
  private running = false;

  constructor(private readonly ctx: AudioContext) {
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    this.exhaust = ctx.createConvolver();
    this.exhaust.normalize = false;
    this.exhaust.connect(this.output).connect(ctx.destination);
    void this.start();
  }

  update(car: CarId, speed: number, gas: boolean): void {
    if (!this.node) return;
    if (car !== this.car) this.fit(car);
    const now = this.ctx.currentTime;
    if (!this.running) {
      this.running = true;
      this.param('running').cancelScheduledValues(now);
      this.param('running').setValueAtTime(1, now);
    }
    glide(this.ctx, this.param('speed'), speed);
    this.param('gas').setValueAtTime(gas ? 1 : 0, now);
    glide(this.ctx, this.output.gain, PROFILES[car].volume * HEADROOM);
  }

  silence(): void {
    glide(this.ctx, this.output.gain, 0);
    if (!this.running) return;
    this.running = false;
    this.param('running').setValueAtTime(0, this.ctx.currentTime + FADE);
  }

  /** The race starts without waiting for this; the engine joins in when it is ready. */
  private async start(): Promise<void> {
    try {
      await this.ctx.audioWorklet.addModule(processorUrl);
      this.node = new AudioWorkletNode(this.ctx, 'engine', {
        numberOfInputs: 0,
        outputChannelCount: [2],
      });
      this.node.connect(this.exhaust);
    } catch {
      // A browser without audio worklets plays everything but the engine.
    }
  }

  /** Puts another car's engine and exhaust in. */
  private fit(car: CarId): void {
    this.car = car;
    const response = exhaustResponse(this.ctx.sampleRate, PROFILES[car]);
    const buffer = this.ctx.createBuffer(2, response[0].length, this.ctx.sampleRate);
    response.forEach((channel, side) => {
      buffer.copyToChannel(channel, side);
    });
    this.exhaust.buffer = buffer;
    this.node?.port.postMessage(car);
  }

  private param(name: 'speed' | 'gas' | 'running'): AudioParam {
    return this.node?.parameters.get(name) as AudioParam;
  }
}
