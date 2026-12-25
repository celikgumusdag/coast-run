import { CONFIG } from '../core/Config.js';

const GEARS = 4;

/** Engine and brake sounds, synthesized with the Web Audio API (no audio files). */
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
    if (this.muted) this.silence();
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
