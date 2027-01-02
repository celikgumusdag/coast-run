import { CONFIG } from '../config/game';
import type { CarId } from '../rendering/cars';
import { playCoin } from './coin';
import { playCrash } from './crash';
import { type CrowdSound, playApplause, playDisappointment, stopCrowd } from './crowd';
import { EngineSound } from './EngineSound';
import { PROFILES } from './engine/profiles';
import { NosSound } from './NosSound';
import { createNoise } from './noise';
import { Siren } from './Siren';
import { SkidSound } from './SkidSound';

export interface DrivingSound {
  car: CarId;
  speed: number;
  gas: boolean;
  burning: boolean;
  drifting: boolean;
}

interface Graph {
  ctx: AudioContext;
  engine: EngineSound;
  siren: Siren;
  nos: NosSound;
  skid: SkidSound;
  noise: AudioBuffer;
}

/** The game's single point of contact with Web Audio. Everything is synthesized. */
export class SoundController {
  private graph: Graph | null = null;
  private crowd: CrowdSound | null = null;
  private mutedHere = false;
  private mutedOutside = false;
  private coinsInRow = 0;
  private lastCoin = 0;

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
    this.mutedHere = !this.mutedHere;
    this.hush();
  }

  /** The sound button of the site around the game; the M key cannot undo it. */
  muteFromOutside(muted: boolean): void {
    this.mutedOutside = muted;
    this.hush();
  }

  private get muted(): boolean {
    return this.mutedHere || this.mutedOutside;
  }

  private hush(): void {
    if (!this.muted) return;
    this.silence();
    this.stopApplause();
  }

  update({ car, speed, gas, burning, drifting }: DrivingSound): void {
    if (!this.graph || this.muted) return;
    const { engine, siren, nos, skid } = this.graph;
    const ratio = Math.min(1, speed / CONFIG.MAX_SPEED);
    engine.update(car, ratio, gas);
    siren.on = Boolean(PROFILES[car].siren);
    nos.update(burning);
    skid.update(drifting);
  }

  /** Coins taken shortly after each other climb the scale. */
  coin(): void {
    if (!this.graph || this.muted) return;
    const now = this.graph.ctx.currentTime;
    this.coinsInRow = now - this.lastCoin < 0.5 ? this.coinsInRow + 1 : 0;
    this.lastCoin = now;
    playCoin(this.graph.ctx, Math.min(this.coinsInRow, 7));
  }

  /** A can of nitrous: two bells, an octave up. */
  refill(): void {
    if (this.graph && !this.muted) playCoin(this.graph.ctx, 12);
  }

  /** A longer combo sounds higher. */
  feat(combo: number): void {
    if (this.graph && !this.muted) playCoin(this.graph.ctx, Math.min(combo + 1, 9));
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
    this.graph.nos.silence();
    this.graph.skid.silence();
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
  const nos = new NosSound(ctx, loop);
  const skid = new SkidSound(ctx, loop);
  loop.start();

  return { ctx, engine, siren, nos, skid, noise };
}
