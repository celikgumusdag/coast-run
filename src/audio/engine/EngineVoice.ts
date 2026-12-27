import { CombustionEngine } from './CombustionEngine';
import { Drivetrain } from './Drivetrain';
import { ElectricMotor } from './ElectricMotor';
import type { EngineProfile } from './profiles';

/** Seconds over which the loudness is evened out. */
const EVEN_OUT = 0.35;

/** One car's complete engine sound, before its exhaust system and body colour it. */
export class EngineVoice {
  readonly drivetrain: Drivetrain;
  private readonly source: CombustionEngine | ElectricMotor;
  private readonly drive: number;
  private power = 0;

  constructor(
    private readonly sampleRate: number,
    private readonly profile: EngineProfile,
  ) {
    this.drivetrain = new Drivetrain(profile);
    this.drive = profile.kind === 'combustion' ? profile.drive : 1;
    this.source =
      profile.kind === 'combustion'
        ? new CombustionEngine(sampleRate, profile)
        : new ElectricMotor(sampleRate);
  }

  render(left: Float32Array, right: Float32Array, speed: number, gas: boolean): void {
    const dt = left.length / this.sampleRate;
    this.drivetrain.update(dt, speed, gas);
    const { rpm, load } = this.drivetrain;
    this.source.render(left, right, rpm, load, speed);

    let sum = 0;
    for (let i = 0; i < left.length; i++) sum += (left[i] ?? 0) ** 2 + (right[i] ?? 0) ** 2;
    const now = sum / (2 * left.length);
    this.power += (now - this.power) * Math.min(1, (this.power === 0 ? 1 : dt) / EVEN_OUT);
    const revs = rpm / this.profile.redline;
    // All cars come out about equally loud, and louder with revs and throttle.
    const idling = this.profile.kind === 'electric' ? 0.05 : 0.13;
    const wanted = idling + 0.12 * load + 0.1 * revs;
    const gain = Math.min(12, wanted / Math.sqrt(this.power + 1e-7));

    for (let i = 0; i < left.length; i++) {
      left[i] = Math.tanh((left[i] ?? 0) * gain * this.drive) / this.drive;
      right[i] = Math.tanh((right[i] ?? 0) * gain * this.drive) / this.drive;
    }
  }
}
