import { Noise, Resonance } from './dsp';
import type { EngineProfile } from './profiles';

const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000] as const;
/** Level of each band (dB) behind open pipes and behind a good muffler. */
const OPEN = [-5, -1, 0, -1, -3, -4, -6, -14] as const;
const MUFFLED = [-3, 0, 0, -4, -10, -16, -25, -36] as const;

/**
 * What the exhaust system and the car's body add to a single click: a dense, dark ringing
 * that is gone in a tenth of a second. Real recordings of it fall by 30 dB in 35 to 95 ms,
 * the high tones first. This one is made up from the same numbers.
 */
export function exhaustResponse(
  sampleRate: number,
  profile: EngineProfile,
): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const electric = profile.kind === 'electric';
  const muffler = electric ? 0.1 : profile.muffler;
  const ring = (electric ? 45 : profile.ring) / 1000;
  const length = Math.round(sampleRate * ring * 2.2);

  const channel = (seed: number): Float32Array<ArrayBuffer> => {
    const out = new Float32Array(length);
    BANDS.forEach((hz, band) => {
      const noise = new Noise(seed * 131 + band * 17 + 3);
      const filter = new Resonance(sampleRate, hz, 1.1);
      const db = (OPEN[band] ?? 0) * (1 - muffler) + (MUFFLED[band] ?? 0) * muffler;
      // Bands carry equal power, though the higher ones are wider.
      const level = 10 ** (db / 20) / Math.sqrt(hz / 250);
      const time = ring * Math.min(1.25, (400 / hz) ** 0.22);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const swell = 1 - Math.exp(-t * hz * 2);
        out[i] =
          (out[i] ?? 0) + filter.next(noise.next()) * level * swell * Math.exp((-3.45 * t) / time);
      }
    });
    let energy = 0;
    for (const x of out) energy += x * x;
    const scale = 0.6 / Math.sqrt(energy);
    for (let i = 0; i < length; i++) out[i] = (out[i] ?? 0) * scale;
    // The direct sound comes first and keeps the pulses crisp.
    out[0] = (out[0] ?? 0) + 1.1 * (1 - 0.65 * muffler);
    return out;
  };
  return [channel(1), channel(2)];
}
