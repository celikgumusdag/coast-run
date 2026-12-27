import type { CarId } from '../../rendering/cars';
import { EngineVoice } from './EngineVoice';
import { PROFILES } from './profiles';

/** What the audio thread offers; TypeScript only knows the page's side. */
declare const sampleRate: number;
declare function registerProcessor(name: string, processor: unknown): void;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}

/** Runs the engine on the audio thread, where a slow frame of the game cannot make it stutter. */
class EngineProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return ['speed', 'gas', 'running'].map((name) => ({ name, automationRate: 'k-rate' }));
  }

  private voice: EngineVoice | null = null;

  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<CarId>) => {
      this.voice = new EngineVoice(sampleRate, PROFILES[data]);
    };
  }

  process(
    _inputs: Float32Array[][],
    outputs: Float32Array[][],
    parameters: Record<'speed' | 'gas' | 'running', Float32Array>,
  ): boolean {
    const [left, right] = outputs[0] ?? [];
    // Nothing to do in the menus: silence costs no battery.
    if (!left || !right || !this.voice || !parameters.running[0]) return true;
    this.voice.render(left, right, parameters.speed[0] ?? 0, (parameters.gas[0] ?? 0) > 0.5);
    return true;
  }
}

registerProcessor('engine', EngineProcessor);
