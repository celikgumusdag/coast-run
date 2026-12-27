import { describe, expect, it } from 'vitest';
import { Drivetrain } from '../../src/audio/engine/Drivetrain';
import { EngineVoice } from '../../src/audio/engine/EngineVoice';
import { exhaustResponse } from '../../src/audio/engine/exhaustResponse';
import { type EngineProfile, PROFILES } from '../../src/audio/engine/profiles';

const RATE = 24_000;
const BLOCK = 128;
const cars = Object.entries(PROFILES);

/** The engine at a steady speed, after it has settled. */
function hold(
  profile: EngineProfile,
  speed: number,
  gas = true,
): { sound: Float32Array; rpm: number } {
  const voice = new EngineVoice(RATE, profile);
  const right = new Float32Array(BLOCK);
  const sound = new Float32Array(RATE + (BLOCK - (RATE % BLOCK)));
  for (let i = 0; i < RATE * 2; i += BLOCK) voice.render(right, right.slice(), speed, gas);
  for (let i = 0; i < sound.length; i += BLOCK) {
    voice.render(sound.subarray(i, i + BLOCK), right, speed, gas);
  }
  return { sound, rpm: voice.drivetrain.rpm };
}

const loudness = (x: Float32Array) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);

/** Strength of the tone that comes `order` times per turn of the crank. */
function order({ sound, rpm }: { sound: Float32Array; rpm: number }, order: number): number {
  const w = (2 * Math.PI * order * rpm) / 60 / RATE;
  let re = 0;
  let im = 0;
  sound.forEach((v, i) => {
    const window = 1 - Math.cos((2 * Math.PI * i) / sound.length);
    re += v * window * Math.cos(w * i);
    im += v * window * Math.sin(w * i);
  });
  return Math.hypot(re, im) / sound.length;
}

describe.each(cars)('the engine of %s', (_, profile) => {
  it('is heard at rest and louder at speed, and never distorts', () => {
    const idle = hold(profile, 0, false).sound;
    const fast = hold(profile, 0.9).sound;
    expect(loudness(idle)).toBeGreaterThan(0.02);
    expect(loudness(fast)).toBeGreaterThan(loudness(idle));
    for (const sound of [idle, fast]) {
      expect(sound.every((v) => Math.abs(v) <= 1)).toBe(true);
    }
  });

  it('uses all its gears and stays below the red line', () => {
    const drivetrain = new Drivetrain(profile);
    const used = new Set<number>();
    for (let speed = 0; speed <= 1; speed += 0.0005) {
      drivetrain.update(0.003, speed, true);
      used.add(drivetrain.gear);
      expect(drivetrain.rpm).toBeLessThanOrEqual(profile.redline);
    }
    expect(used.size).toBe(profile.gears.length);
    for (let i = 0; i < 600; i++) drivetrain.update(0.01, 0, false);
    expect([drivetrain.gear, Math.round(drivetrain.rpm)]).toEqual([0, profile.idle]);
  });

  it('has an exhaust that rings briefly', () => {
    const [left] = exhaustResponse(RATE, profile);
    expect(left.length / RATE).toBeLessThan(0.25);
    expect(loudness(left.slice(-200))).toBeLessThan(loudness(left.slice(1, 201)) / 10);
  });
});

describe('the firing order', () => {
  it('gives the muscle car the burble that the flat-plane V8 does not have', () => {
    const burble = (profile: EngineProfile) => {
      const engine = hold(profile, 0.9);
      const uneven = order(engine, 1.5) + order(engine, 2.5) + order(engine, 5.5);
      return uneven / (order(engine, 4) + order(engine, 8));
    };
    expect(burble(PROFILES.muscle)).toBeGreaterThan(5 * burble(PROFILES.supercar));
  });

  it('makes the buggy gallop: its two cylinders do not fire evenly', () => {
    const engine = hold(PROFILES.buggy, 0.9);
    expect(order(engine, 0.5) + order(engine, 1.5)).toBeGreaterThan(order(engine, 1) / 3);
  });
});
