import { CONFIG } from '../config/game';
import type { CarId } from '../rendering/cars';
import { BrakeSound } from './BrakeSound';
import { playCrash } from './crash';
import { type CrowdSound, playApplause, playDisappointment, stopCrowd } from './crowd';
import { EngineSound } from './EngineSound';
import { createNoise } from './noise';
import { Siren } from './Siren';
import { VOICES } from './voices';

export interface DrivingSound {
  car: CarId;
  speed: number;
  gas: boolean;
  braking: boolean;
}

interface Graph {
  ctx: AudioContext;
  engine: EngineSound;
  siren: Siren;
  brake: BrakeSound;
  noise: AudioBuffer;
}

/** The game's single point of contact with Web Audio. Everything is synthesized. */
export class SoundController {
  private graph: Graph | null = null;
  private crowd: CrowdSound | null = null;
  private muted = false;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.silence();
    });
  }

  /** Browsers only allow audio after a user gesture, so call this from one. */
  unlock(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.graph ??= build(new AudioCtx());
    if (this.graph.ctx.state !== 'running') void this.graph.ctx.resume();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    if (this.muted) {
      this.silence();
      this.stopApplause();
    }
  }

  update({ car, speed, gas, braking }: DrivingSound): void {
    if (!this.graph || this.muted) return;
    const { engine, siren, brake } = this.graph;
    const ratio = speed / CONFIG.MAX_SPEED;
    const voice = VOICES[car];
    engine.update(voice, ratio, gas);
    siren.on = Boolean(voice.siren);
    brake.update(braking, ratio);
  }

  crash(): void {
    if (this.graph && !this.muted) playCrash(this.graph.ctx, this.graph.noise);
  }

  applause(): void {
    if (!this.graph || this.muted) return;
    this.stopApplause();
    this.crowd = playApplause(this.graph.ctx);
  }

  disappointed(): void {
    if (!this.graph || this.muted) return;
    this.stopApplause();
    this.crowd = playDisappointment(this.graph.ctx);
  }

  stopApplause(): void {
    if (!this.crowd) return;
    stopCrowd(this.crowd);
    this.crowd = null;
  }

  silence(): void {
    if (!this.graph) return;
    this.graph.engine.silence();
    this.graph.brake.silence();
    this.graph.siren.on = false;
  }
}

function build(ctx: AudioContext): Graph {
  const engine = new EngineSound(ctx);
  const siren = new Siren(ctx);
  const noise = createNoise(ctx);

  const loop = ctx.createBufferSource();
  loop.buffer = noise;
  loop.loop = true;
  engine.addRasp(loop);
  const brake = new BrakeSound(ctx, loop);
  loop.start();

  return { ctx, engine, siren, brake, noise };
}
