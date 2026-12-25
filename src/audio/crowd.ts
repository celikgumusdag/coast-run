/** A crowd sound that is playing and can be cut short. */
export interface CrowdSound {
  out: AudioNode;
  sources: AudioScheduledSourceNode[];
}

/** Race finished: a short victory fanfare, then a crowd that cheers, whistles and claps. */
export function playApplause(ctx: AudioContext, seconds = 6): CrowdSound {
  const now = ctx.currentTime;

  const out = ctx.createGain();
  out.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];
  const play = (source: AudioScheduledSourceNode, at: number, stop?: number) => {
    source.start(now + at);
    if (stop) source.stop(now + stop);
    sources.push(source);
  };

  // Ta-ta-ta-taaa: two slightly detuned saws per note sound like brass.
  const brass = ctx.createBiquadFilter();
  brass.type = 'lowpass';
  brass.frequency.value = 2600;
  brass.connect(out);
  const notes: [chord: number[], at: number, length: number][] = [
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
  crowd.buffer = createCrowdBuffer(ctx, seconds);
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

  return { out, sources };
}

/** Many people, each clapping at their own pace and pitch, over a cheering roar. */
function createCrowdBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(rate * seconds), rate);
  const data = buffer.getChannelData(0);
  const swell = (t: number) => Math.max(0, Math.min(1, t / 0.6, (seconds - t) / 2));

  // Two-pole resonator, so each sound gets its own pitch.
  const resonator = (freq: number, q: number) => {
    const r = Math.exp((-Math.PI * freq) / (q * rate));
    const c = 2 * r * Math.cos((2 * Math.PI * freq) / rate);
    let y1 = 0;
    let y2 = 0;
    return (x: number) => {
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
        data[start + k] =
          (data[start + k] as number) +
          clap(Math.random() * 2 - 1) * loud * Math.exp((-7 * k) / clapLength);
      }
    }
  }

  // The "yeaaah": noise shaped by vowel-like resonances.
  const [a, e, o] = [resonator(650, 5), resonator(1100, 6), resonator(2500, 8)];
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const x = Math.random() * 2 - 1;
    const wobble = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 2.3);
    data[i] = (data[i] as number) + (a(x) + e(x) * 0.7 + o(x) * 0.35) * 0.55 * wobble * swell(t);
  }

  // Keep the loudest peak at a known level.
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < data.length; i++) data[i] = (data[i] as number) * (0.6 / (peak || 1));
  return buffer;
}

/** Time ran out: a disappointed crowd going "aaaaw", sliding down in pitch. */
export function playDisappointment(ctx: AudioContext, seconds = 2.4): CrowdSound {
  const now = ctx.currentTime;

  const out = ctx.createGain();
  out.gain.value = 1.8;
  out.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];

  // Mouth shape: "a" resonances that close towards "o".
  const mouth = ctx.createGain();
  const formants: [from: number, to: number, q: number, level: number][] = [
    [800, 520, 5, 1],
    [1200, 850, 7, 0.7],
    [2600, 2300, 9, 0.2],
  ];
  for (const [from, to, q, level] of formants) {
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

  return { out, sources };
}

export function stopCrowd({ out, sources }: CrowdSound): void {
  out.disconnect();
  for (const source of sources) source.stop();
}
