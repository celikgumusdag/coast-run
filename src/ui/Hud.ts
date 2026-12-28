import { CONFIG } from '../config/game';
import { dollars } from '../config/money';
import { find } from './dom';

export interface HudReadout {
  /** 'idle' shows a full clock: nothing is being raced. */
  phase: 'idle' | 'race' | 'paused';
  time: number;
  maxTime: number;
  bonus: boolean;
  distanceKm: number;
  speedKmh: number;
  cash: number;
  /** The nitrous bottle, from 0 to 1. */
  nos: number;
  burning: boolean;
}

/** Setting a text, even the same one, makes the browser lay out the page again. */
function write(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** Time, distance and speed across the top of the screen. */
export class Hud {
  private readonly time = find('#time');
  private readonly distance = find('#dist');
  private readonly speed = find('#spd');
  private readonly timerBox = find('#timerBox');
  private readonly cash = find('#cash');
  private readonly nos = find('#nos');
  private readonly pad = find('#pad');
  private readonly hint = find('#hint');
  private readonly timerFill = find('#timerFill');

  /** A line of help for a new player; an empty one takes it away. */
  showHint(text: string): void {
    write(this.hint, text);
  }

  update(readout: HudReadout): void {
    const { phase, time, maxTime, bonus, distanceKm, speedKmh, cash, nos } = readout;
    const seconds = Math.ceil(time);

    const clock = `${(phase === 'idle' ? CONFIG.INITIAL_TIME : time).toFixed(1)}s`;
    write(this.time, clock);
    write(this.distance, `${distanceKm.toFixed(2)} km`);
    write(this.speed, `${speedKmh} km/h`);
    write(this.cash, dollars(cash));
    for (const gauge of [this.nos, this.pad]) {
      gauge.style.setProperty('--nos', nos.toFixed(2));
      gauge.classList.toggle('burning', readout.burning);
      gauge.classList.toggle('nos-empty', nos < CONFIG.NOS_MIN && !readout.burning);
    }

    const percent = Math.max(0, Math.min(100, (time / Math.max(maxTime, 1)) * 100));
    this.timerFill.style.width = `${percent.toFixed(1)}%`;

    const racing = phase === 'race';
    this.timerBox.classList.toggle('warn', racing && seconds <= 12 && seconds > 5);
    this.timerBox.classList.toggle('crit', racing && seconds <= 5 && time > 0);
    this.timerBox.classList.toggle('bonus', bonus);
  }
}
