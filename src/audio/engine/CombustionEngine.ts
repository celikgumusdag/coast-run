import { Noise, Pipe, Resonance, Smooth } from './dsp';
import type { CombustionProfile } from './profiles';

const CYCLE = 720;
/** The exhaust valve opens this many degrees after firing. */
const EXHAUST = 140;
const INTAKE = 360;
/** Sound runs through a header at about this many metres per second. */
const HOT_GAS = 520;

interface Firing {
  /** Strength of the current pulse; no two are the same. */
  strength: number;
  angle: number;
}

/**
 * A piston engine as its physics make it sound: every cylinder sends a pressure pulse into
 * its pipe when the exhaust valve opens, and breathes in noisily a little later. The pattern
 * of the pulses is what tells a V8 from a flat four. After the physically informed model of
 * Baldan et al. (2015), with the pulse shape of Doerfler and Wyse (2026).
 */
export class CombustionEngine {
  private readonly noise = new Noise(7);
  private readonly firings: Firing[];
  private readonly pipes: readonly [Pipe, Pipe];
  private readonly still: readonly [Smooth, Smooth];
  private readonly hiss: Smooth;
  private readonly dull: readonly [Smooth, Smooth];
  private readonly air: Resonance;
  private readonly airHigh: Resonance;
  private readonly tappet: Resonance;
  private readonly knockLow: Resonance;
  private readonly knockHigh: Resonance;
  private readonly tips: Resonance;
  private readonly whistle: Resonance;
  private readonly sigh: Resonance;
  private readonly draught: Smooth;
  private readonly before: [number, number] = [0, 0];
  private angle = 0;
  private click = 0;
  private bang = 0;
  private bangRate = 0;
  private spool = 0;
  private release = 0;
  private wasOpen = false;
  private whine = 0;
  private turboPhase = 0;
  private fanPhase = 0;

  constructor(
    private readonly sampleRate: number,
    private readonly profile: CombustionProfile,
  ) {
    const { pipes, reflection, intake, tips } = profile;
    const sr = sampleRate;
    this.firings = profile.cylinders.map(() => ({ strength: 1, angle: 0 }));
    this.pipes = [
      new Pipe(sr, pipes[0], reflection, 2600),
      new Pipe(sr, pipes[1], reflection, 2600),
    ];
    this.still = [new Smooth(sr, 18), new Smooth(sr, 18)];
    this.hiss = new Smooth(sr, 3200 - 2400 * profile.muffler);
    this.dull = [new Smooth(sr, 4200), new Smooth(sr, 4200)];
    this.air = new Resonance(sr, intake[1], 1.6);
    this.airHigh = new Resonance(sr, intake[1] * 3.1, 1.2);
    this.tappet = new Resonance(sr, 3900, 5);
    this.knockLow = new Resonance(sr, 1350, 3);
    this.knockHigh = new Resonance(sr, 2900, 4);
    this.tips = new Resonance(sr, tips?.[1] ?? 1000, 13);
    this.whistle = new Resonance(sr, 5000, 18);
    this.sigh = new Resonance(sr, 2600, 0.8);
    this.draught = new Smooth(sr, 900);
  }

  /** Fills a block with the engine at these revs; `load` is the throttle, `speed` 0..1. */
  render(left: Float32Array, right: Float32Array, rpm: number, load: number, speed: number): void {
    const { profile, sampleRate, noise } = this;
    const { cylinders, lumpy, breath, valves = 0, knock = 0, turbo = 0, fan = 0 } = profile;
    const degrees = rpm * 6; // per second
    const step = degrees / sampleRate;
    const revs = rpm / profile.redline;

    // A pulse rises within a few degrees, sharper under load, and dies away over time or,
    // at high revs, because the piston has pushed everything out.
    const rise = degrees / (5 + (1 - load) * 9);
    const fall = 1000 / profile.pulse + degrees / 75;
    const strength = 0.2 + 0.8 * load;
    const uneven = lumpy * (1 - 0.88 * Math.min(1, revs * 1.5));
    const hissing = breath * (0.35 + 0.65 * load);
    // The derivative is what an open pipe end radiates; equal to the pressure at 260 Hz.
    const slope = sampleRate / (2 * Math.PI * 260);

    this.spool += (load * Math.min(1, revs * 1.7) - this.spool) * 0.006;
    if (load > 0.4) this.wasOpen = true;
    else if (load < 0.2 && this.wasOpen) {
      this.wasOpen = false;
      this.release = turbo * this.spool * 5;
    }
    this.whistle.tune(2400 + this.spool * 5200, 20);
    const popping = load < 0.2 && revs > 0.42 ? ((profile.pops ?? 0) * revs) / sampleRate : 0;

    for (let i = 0; i < left.length; i++) {
      this.angle += step;
      if (this.angle >= CYCLE) this.angle -= CYCLE;
      const white = noise.next();
      const hiss = this.hiss.next(white) * 2;

      let flowLeft = 0;
      let flowRight = 0;
      let suction = 0;
      for (let c = 0; c < cylinders.length; c++) {
        const cylinder = cylinders[c];
        const firing = this.firings[c];
        if (!cylinder || !firing) continue;
        let angle = this.angle - cylinder.at;
        if (angle < 0) angle += CYCLE;
        if (angle < firing.angle) {
          firing.strength = 1 + uneven * 1.5 * noise.next();
          this.click += valves * (0.7 + 0.3 * noise.next());
          this.bang += knock * (0.6 + 0.4 * load) * (1 + 0.5 * noise.next());
        }
        firing.angle = angle;

        const late = cylinder.header ? (cylinder.header / HOT_GAS) * degrees : 0;
        let open = angle - EXHAUST - late;
        if (open < 0) open += CYCLE;
        if (open < 420) {
          const t = open / degrees;
          let flow = (1 - Math.exp(-rise * t)) * Math.exp(-fall * t) * strength;
          // What is left leaves with the rising piston.
          if (open < 230) flow += 0.16 * Math.sin((open / 230) * Math.PI) ** 2;
          flow *= firing.strength;
          if (cylinder.side === 0) flowLeft += flow;
          else flowRight += flow;
        }
        const drawn = angle - INTAKE;
        if (drawn > 0 && drawn < 200) suction += Math.sin((drawn / 200) * Math.PI);
      }

      if (popping > 0 && Math.abs(noise.next()) < popping * 2) {
        this.bangRate = 0.6 + 0.4 * Math.abs(noise.next());
      }
      this.bangRate *= 1 - 190 / sampleRate;
      const pop = this.bangRate * (0.8 + 0.9 * hiss);

      // Gas rushes loudest while a pulse passes, so the hiss beats along with the engine.
      const rush = hissing * hiss * 0.5;
      const a = this.exhaust(0, flowLeft + pop, slope) + flowLeft * rush;
      const b = this.exhaust(1, flowRight + pop * 0.6, slope) + flowRight * rush;

      // The driver hears one pipe louder than the other; without that, the sides would add
      // up to an even row of pulses and the burble would be gone.
      let l = a + b * 0.5;
      let r = a * 0.62 + b * 0.86;

      const air = suction * (0.55 + 0.4 * hiss) * (0.15 + 0.85 * load) * profile.intake[0];
      const roar = this.air.next(air) * 2.2 + this.airHigh.next(air) * 0.9;

      const ticking = this.tappet.next(this.click * white) * 9;
      this.click *= 1 - 900 / sampleRate;
      const diesel = this.bang * white;
      const clatter = this.knockLow.next(diesel) * 5 + this.knockHigh.next(diesel) * 4;
      this.bang *= 1 - 520 / sampleRate;

      let extra = roar + ticking + clatter;
      if (profile.tips) extra += this.tips.next(a + b * 0.7) * profile.tips[0] * 3;
      if (turbo) {
        this.turboPhase = (this.turboPhase + (2400 + this.spool * 5200) / sampleRate) % 1;
        const tone = Math.sin(this.turboPhase * 2 * Math.PI) * 0.5;
        extra += (this.whistle.next(white) * 3 + tone) * turbo * this.spool * this.spool;
        extra += this.sigh.next(white) * this.release;
        this.release *= 1 - 7 / sampleRate;
      }
      if (fan) {
        // Twice the crank speed, times the blades that stand out.
        this.fanPhase = (this.fanPhase + ((rpm / 60) * 1.8 * 13) / sampleRate) % 1;
        extra += (Math.sin(this.fanPhase * 2 * Math.PI) * 0.4 + white * 0.5) * fan * revs;
      }
      if (profile.gearWhine) {
        this.whine = (this.whine + (speed * 2600 + 40) / sampleRate) % 1;
        const tooth = Math.sin(this.whine * 2 * Math.PI) + 0.4 * Math.sin(this.whine * 4 * Math.PI);
        extra += tooth * profile.gearWhine * speed * (0.5 + 0.5 * load);
      }
      extra += this.draught.next(white) * 0.15 * speed * speed;

      l += extra;
      r += extra * 0.92;
      left[i] = l;
      right[i] = r;
    }
  }

  /** Pressure at the end of one pipe: the pulses, their echoes, without the steady flow. */
  private exhaust(side: 0 | 1, flow: number, slope: number): number {
    const moving = flow - this.still[side].next(flow);
    const echoed = this.pipes[side].next(moving);
    const change = this.dull[side].next((echoed - this.before[side]) * slope);
    this.before[side] = echoed;
    return echoed * 0.28 + change * 0.72;
  }
}
