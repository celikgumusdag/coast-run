import { CONFIG } from '../core/Config.js';
import { VOICES } from './EngineVoices.js';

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

  update({ speed, gas, braking, car }) {
    if (!this.ctx || this.muted) return;
    const ratio = speed / CONFIG.MAX_SPEED;

    const voice = VOICES[car] || VOICES.muscle;
    if (voice !== this.voice) this._tune(voice);

    // Pitch climbs through each gear, then drops on the shift.
    const scaled = Math.min(ratio * voice.gears, voice.gears - 0.001);
    const gear = Math.floor(scaled);
    const rpm = scaled - gear;
    const pitch = voice.base * (1 + gear * 0.18) + rpm * voice.rev;

    this._set(this.engineLow.frequency, pitch);
    this._set(this.engineHigh.frequency, pitch * voice.ratio);
    this._set(this.engineFilter.frequency, voice.cut[0] + ratio * voice.cut[1] + (gas ? 400 : 0));
    this._set(this.engineGain.gain, ((gas ? 0.11 : 0.06) + ratio * 0.04) * voice.volume);
    if (voice.chug) this._set(this.chug.frequency, voice.chug[0] + ratio * voice.chug[1]);
    if (voice.whistle) {
      this._set(this.whistle.frequency, voice.whistle[0] + ratio * voice.whistle[1]);
      this._set(this.whistleGain.gain, voice.whistle[2] * ratio);
    }
    this._set(this.sirenGain.gain, voice.siren ? 0.05 : 0);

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

  // Race-finish celebration: a short victory fanfare, then a crowd that
  // cheers, whistles and applauds.
  applause(seconds = 6) {
    if (!this.ctx || this.muted) return;
    this.stopApplause();
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const out = ctx.createGain();
    out.connect(ctx.destination);
    const sources = [];
    const play = (source, at, stop) => {
      source.start(now + at);
      if (stop) source.stop(now + stop);
      sources.push(source);
    };

    // Ta-ta-ta-taaa: two slightly detuned saws per note sound like brass.
    const brass = ctx.createBiquadFilter();
    brass.type = 'lowpass';
    brass.frequency.value = 2600;
    brass.connect(out);
    const notes = [
      [[523], 0, 0.13],
      [[659], 0.15, 0.13],
      [[784], 0.3, 0.13],
      [[523, 784, 1047], 0.48, 0.9],
    ];
    for (const [chord, at, length] of notes) {
      for (const freq of chord) {
        for (const detune of [-6, 6]) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.value = freq;
          osc.detune.value = detune;
          const env = ctx.createGain();
          env.gain.setValueAtTime(0, now + at);
          env.gain.linearRampToValueAtTime(0.07, now + at + 0.02);
          env.gain.setValueAtTime(0.07, now + at + length * 0.6);
          env.gain.linearRampToValueAtTime(0, now + at + length);
          osc.connect(env).connect(brass);
          play(osc, at, at + length);
        }
      }
    }

    const crowd = ctx.createBufferSource();
    crowd.buffer = this._crowdBuffer(seconds);
    crowd.connect(out);
    play(crowd, 0.25);

    // Fan whistles: quick upward swoops with a warble.
    for (const at of [1.1, 2.3, 2.55, 3.9]) {
      const osc = ctx.createOscillator();
      const base = 1700 + Math.random() * 500;
      osc.frequency.setValueAtTime(base, now + at);
      osc.frequency.exponentialRampToValueAtTime(base * 1.6, now + at + 0.18);
      osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + at + 0.45);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, now + at);
      env.gain.linearRampToValueAtTime(0.05, now + at + 0.05);
      env.gain.linearRampToValueAtTime(0, now + at + 0.45);
      osc.connect(env).connect(out);
      play(osc, at, at + 0.45);
    }

    this.clapping = { out, sources };
  }

  // Many people, each clapping at their own pace and pitch, over a cheering roar.
  _crowdBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, Math.floor(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    const swell = (t) => Math.max(0, Math.min(1, t / 0.6, (seconds - t) / 2));

    // Two-pole resonator, so each sound gets its own pitch.
    const resonator = (freq, q) => {
      const r = Math.exp((-Math.PI * freq) / (q * rate));
      const c = 2 * r * Math.cos((2 * Math.PI * freq) / rate);
      let y1 = 0;
      let y2 = 0;
      return (x) => {
        const y = x * (1 - r) + c * y1 - r * r * y2;
        y2 = y1;
        y1 = y;
        return y;
      };
    };

    const clapLength = Math.floor(rate * 0.03);
    for (let person = 0; person < 70; person++) {
      const pitch = 800 + Math.random() * 1800;
      const gap = 0.2 + Math.random() * 0.12;
      const volume = 0.15 + Math.random() * 0.35;
      for (let t = Math.random() * 0.5; t < seconds - 0.05; t += gap * (0.9 + Math.random() * 0.2)) {
        const clap = resonator(pitch, 1.6);
        const start = Math.floor(t * rate);
        const loud = volume * swell(t);
        for (let k = 0; k < clapLength && start + k < data.length; k++) {
          data[start + k] += clap(Math.random() * 2 - 1) * loud * Math.exp((-7 * k) / clapLength);
        }
      }
    }

    // The "yeaaah": noise shaped by vowel-like resonances.
    const vowels = [resonator(650, 5), resonator(1100, 6), resonator(2500, 8)];
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const x = Math.random() * 2 - 1;
      const wobble = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 2.3);
      data[i] += (vowels[0](x) + vowels[1](x) * 0.7 + vowels[2](x) * 0.35) * 0.55 * wobble * swell(t);
    }

    // Keep the loudest peak at a known level.
    let peak = 0;
    for (const v of data) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i < data.length; i++) data[i] *= 0.6 / (peak || 1);
    return buffer;
  }

  // Time ran out: a disappointed crowd going "aaaaw", sliding down in pitch.
  disappointed(seconds = 2.4) {
    if (!this.ctx || this.muted) return;
    this.stopApplause();
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const out = ctx.createGain();
    out.gain.value = 1.8;
    out.connect(ctx.destination);
    const sources = [];

    // Mouth shape: "a" resonances that close towards "o".
    const mouth = ctx.createGain();
    for (const [from, to, q, level] of [[800, 520, 5, 1], [1200, 850, 7, 0.7], [2600, 2300, 9, 0.2]]) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.setValueAtTime(from, now);
      filter.frequency.exponentialRampToValueAtTime(to, now + seconds);
      const gain = ctx.createGain();
      gain.gain.value = level;
      mouth.connect(filter).connect(gain).connect(out);
    }

    // A couple of dozen voices, none quite in step with the others.
    for (let i = 0; i < 24; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const pitch = (i % 2 ? 130 : 250) * (0.85 + Math.random() * 0.35);
      const start = now + Math.random() * 0.2;
      const end = now + seconds - Math.random() * 0.4;
      osc.frequency.setValueAtTime(pitch, start);
      osc.frequency.linearRampToValueAtTime(pitch * 1.06, start + 0.3);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.68, end);

      const voice = ctx.createGain();
      voice.gain.setValueAtTime(0, start);
      voice.gain.linearRampToValueAtTime(0.12, start + 0.2);
      voice.gain.setValueAtTime(0.12, start + (end - start) * 0.5);
      voice.gain.linearRampToValueAtTime(0, end);

      osc.connect(voice).connect(mouth);
      osc.start(start);
      osc.stop(end);
      sources.push(osc);
    }

    this.clapping = { out, sources };
  }

  stopApplause() {
    if (!this.clapping) return;
    this.clapping.out.disconnect();
    for (const source of this.clapping.sources) source.stop();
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
    for (const gain of [this.engineGain.gain, this.brakeGain.gain, this.sirenGain.gain]) {
      this._set(gain, 0);
    }
  }

  // Reshapes the engine when the player has switched cars.
  _tune(voice) {
    this.voice = voice;
    [this.engineLow.type, this.engineHigh.type] = voice.wave;
    const depth = voice.chug ? voice.chug[2] : 0;
    this.pulse.gain.value = 1 - depth / 2;
    this.chugDepth.gain.value = depth / 2;
    this.raspGain.gain.value = voice.noise || 0;
    this.whistleGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.whistleGain.gain.value = 0;
  }

  _set(param, value) {
    param.setTargetAtTime(value, this.ctx.currentTime, 0.04);
  }

  _build(ctx) {
    this.ctx = ctx;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(ctx.destination);
    // The chug oscillator pulses this stage, for lumpy or putt-putt engines.
    this.pulse = ctx.createGain();
    this.pulse.connect(this.engineGain);
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.connect(this.pulse);

    this.engineLow = ctx.createOscillator();
    this.engineHigh = ctx.createOscillator();
    this.engineLow.connect(this.engineFilter);
    this.engineHigh.connect(this.engineFilter);

    this.chug = ctx.createOscillator();
    this.chug.type = 'square';
    this.chugDepth = ctx.createGain();
    this.chug.connect(this.chugDepth).connect(this.pulse.gain);

    this.whistle = ctx.createOscillator();
    this.whistleGain = ctx.createGain();
    this.whistleGain.gain.value = 0;
    this.whistle.connect(this.whistleGain).connect(this.engineGain);

    // Police wail: a slow sweep up and down.
    const siren = ctx.createOscillator();
    siren.type = 'triangle';
    siren.frequency.value = 960;
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.45;
    const range = ctx.createGain();
    range.gain.value = 330;
    sweep.connect(range).connect(siren.frequency);
    this.sirenGain = ctx.createGain();
    this.sirenGain.gain.value = 0;
    siren.connect(this.sirenGain).connect(ctx.destination);

    for (const osc of [this.engineLow, this.engineHigh, this.chug, this.whistle, siren, sweep]) {
      osc.start();
    }

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    this.noise = noise;
    source.buffer = noise;
    source.loop = true;

    this.raspGain = ctx.createGain();
    this.raspGain.gain.value = 0;
    source.connect(this.raspGain).connect(this.engineFilter);

    this.brakeFilter = ctx.createBiquadFilter();
    this.brakeFilter.type = 'bandpass';
    this.brakeFilter.Q.value = 9;
    this.brakeGain = ctx.createGain();
    this.brakeGain.gain.value = 0;
    source.connect(this.brakeFilter).connect(this.brakeGain).connect(ctx.destination);
    source.start();
  }
}
