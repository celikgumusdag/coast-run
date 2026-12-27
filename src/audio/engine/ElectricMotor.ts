import { Noise, Smooth } from './dsp';

/**
 * Tones per turn of the motor shaft, and their levels. The 8th comes from a slightly
 * off-centre rotor, the 21st and 42nd from the reduction gear, the 48th from the motor's
 * slots: the orders that stand out in measurements of real electric cars.
 */
const ORDERS: readonly (readonly [order: number, level: number])[] = [
  [4, 0.2],
  [8, 0.34],
  [16, 0.1],
  [21, 0.2],
  [42, 0.07],
  [48, 0.1],
];

/** The soft chord an electric car plays so that people hear it coming, in Hz at rest. */
const CHORD = [82, 123.5, 164.8, 247.6] as const;

/** An electric car: whining motor, humming inverter, wind and tyres. */
export class ElectricMotor {
  private readonly noise = new Noise(11);
  private readonly phases = new Float64Array(ORDERS.length);
  private readonly chord = new Float64Array(CHORD.length * 2);
  private readonly tyres: Smooth;
  private readonly wind: Smooth;
  private inverter = 0;
  private wobble = 0;

  constructor(private readonly sampleRate: number) {
    this.tyres = new Smooth(sampleRate, 420);
    this.wind = new Smooth(sampleRate, 2400);
  }

  render(left: Float32Array, right: Float32Array, rpm: number, load: number, speed: number): void {
    const { sampleRate, noise } = this;
    const turn = rpm / 60;
    const torque = 0.3 + 0.7 * load;
    // The inverter switches in steps: it pulls away with a rising row of tones.
    const switching = 1150 + Math.min(4, Math.floor(speed * 26)) * 430;
    const pulling = load * Math.max(0, 1 - speed * 4.2);

    for (let i = 0; i < left.length; i++) {
      const white = noise.next();
      this.wobble = (this.wobble + 5.3 / sampleRate) % 1;
      const shake = 1 + 0.0025 * Math.sin(this.wobble * 2 * Math.PI);

      let l = 0;
      let r = 0;
      for (let o = 0; o < ORDERS.length; o++) {
        const [order, level] = ORDERS[o] ?? [0, 0];
        const phase = ((this.phases[o] ?? 0) + (turn * order * shake) / sampleRate) % 1;
        this.phases[o] = phase;
        const tone = Math.sin(phase * 2 * Math.PI) * level * torque * Math.min(1, speed * 5);
        l += tone * (o % 2 ? 0.8 : 1);
        r += tone * (o % 2 ? 1 : 0.8);
      }

      this.inverter = (this.inverter + switching / sampleRate) % 1;
      const electric = this.inverter * 2 * Math.PI;
      const hum =
        Math.sin(electric + 1.6 * Math.sin((this.phases[0] ?? 0) * 2 * Math.PI)) * 0.16 * pulling;

      for (let c = 0; c < CHORD.length; c++) {
        const hz = (CHORD[c] ?? 0) * (1 + speed * 1.5);
        for (const side of [0, 1] as const) {
          const n = c * 2 + side;
          const detune = side ? 1.004 : 0.997;
          const phase = ((this.chord[n] ?? 0) + (hz * detune) / sampleRate) % 1;
          this.chord[n] = phase;
          // A soft saw: a sine that leans over.
          const at = phase * 2 * Math.PI;
          const tone = (Math.sin(at) + 0.45 * Math.sin(2 * at) + 0.2 * Math.sin(3 * at)) * 0.085;
          if (side) r += tone * (0.45 + 0.75 * load);
          else l += tone * (0.45 + 0.75 * load);
        }
      }

      const road = this.tyres.next(white) * 1.6 * speed + this.wind.next(white) * 0.28 * speed ** 2;
      left[i] = l + hum + road;
      right[i] = r + hum + road * 0.9;
    }
  }
}
