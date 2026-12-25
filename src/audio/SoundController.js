import { CONFIG } from '../core/Config.js';

const GEARS = 4;

/** Engine, brake and crash sounds, synthesized with the Web Audio API (no audio files). */
export class SoundController {
  constructor() {
    this.ctx = null;
    this.muted = false;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.silence();
    });
  }

  // Browsers only allow audio after a user gesture, so call this from one.
  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) this._build(new AudioCtx());
    if (this.ctx.state !== 'running') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.silence();
      this.stopApplause();
    }
  }

  update({ speed, gas, braking }) {
    if (!this.ctx || this.muted) return;
    const ratio = speed / CONFIG.MAX_SPEED;

    // Pitch climbs through each gear, then drops on the shift.
    const scaled = Math.min(ratio * GEARS, GEARS - 0.001);
    const gear = Math.floor(scaled);
    const rpm = scaled - gear;
    const pitch = 55 + gear * 14 + rpm * (gear === 0 ? 75 : 55);

    this._set(this.engineLow.frequency, pitch / 2);
    this._set(this.engineHigh.frequency, pitch);
    this._set(this.engineFilter.frequency, 350 + ratio * 1200 + (gas ? 600 : 0));
    this._set(this.engineGain.gain, (gas ? 0.11 : 0.06) + ratio * 0.04);

    const screech = braking && ratio > 0.08 ? 0.05 + ratio * 0.2 : 0;
    this._set(this.brakeGain.gain, screech);
    this._set(this.brakeFilter.frequency, 1400 + ratio * 1200);
  }

  // One-shot impact: a burst of muffled noise over a falling low thud.
  crash() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const burst = this.ctx.createBufferSource();
    burst.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3500, now);
    filter.frequency.exponentialRampToValueAtTime(250, now + 0.45);
    this._hit(burst, filter, 0.5, 0.5);

    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(130, now);
    thud.frequency.exponentialRampToValueAtTime(35, now + 0.25);
    this._hit(thud, null, 0.4, 0.3);
  }

  // A small crowd clapping: many short noise bursts at random moments,
  // swelling quickly and thinning out towards the end.
  applause(seconds = 4) {
    if (!this.ctx || this.muted) return;
    this.stopApplause();
    const ctx = this.ctx;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, rate * seconds, rate);
    const data = buffer.getChannelData(0);
    const clapLength = Math.floor(rate * 0.025);

    for (let i = 0; i < seconds * 110; i++) {
      const at = Math.random() * (seconds - 0.03);
      const swell = Math.min(1, at / 0.5) * Math.min(1, (seconds - at) / 1.5);
      const loudness = (0.25 + Math.random() * 0.75) * swell;
      const start = Math.floor(at * rate);
      for (let k = 0; k < clapLength; k++) {
        data[start + k] += (Math.random() * 2 - 1) * loudness * Math.exp((-6 * k) / clapLength);
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.45;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    this.clapping = source;
  }

  stopApplause() {
    this.clapping?.stop();
    this.clapping = null;
  }

  _hit(source, filter, volume, duration) {
    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    (filter ? source.connect(filter) : source).connect(gain).connect(this.ctx.destination);
    source.start(now);
    source.stop(now + duration);
  }

  silence() {
    if (!this.ctx) return;
    for (const gain of [this.engineGain.gain, this.brakeGain.gain]) {
      this._set(gain, 0);
    }
  }

  _set(param, value) {
    param.setTargetAtTime(value, this.ctx.currentTime, 0.04);
  }

  _build(ctx) {
    this.ctx = ctx;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.connect(this.engineGain).connect(ctx.destination);

    this.engineLow = ctx.createOscillator();
    this.engineLow.type = 'square';
    this.engineHigh = ctx.createOscillator();
    this.engineHigh.type = 'sawtooth';
    for (const osc of [this.engineLow, this.engineHigh]) {
      osc.connect(this.engineFilter);
      osc.start();
    }

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    this.noise = noise;
    source.buffer = noise;
    source.loop = true;

    this.brakeFilter = ctx.createBiquadFilter();
    this.brakeFilter.type = 'bandpass';
    this.brakeFilter.Q.value = 9;
    this.brakeGain = ctx.createGain();
    this.brakeGain.gain.value = 0;
    source.connect(this.brakeFilter).connect(this.brakeGain).connect(ctx.destination);
    source.start();
  }
}
