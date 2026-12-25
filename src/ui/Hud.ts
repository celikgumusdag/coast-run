import { CONFIG } from '../config/game';
import { find } from './dom';

export interface HudReadout {
  /** 'idle' shows a full clock: nothing is being raced. */
  phase: 'idle' | 'race' | 'paused';
  time: number;
  maxTime: number;
  endless: boolean;
  bonus: boolean;
  distanceKm: number;
  speedKmh: number;
}

/** Time, distance and speed across the top of the screen. */
export class Hud {
  private readonly time = find('#time');
  private readonly distance = find('#dist');
  private readonly speed = find('#spd');
  private readonly timerBox = find('#timerBox');
  private readonly timerFill = find('#timerFill');

  update({ phase, time, maxTime, endless, bonus, distanceKm, speedKmh }: HudReadout): void {
    const seconds = Math.ceil(time);

    let clock = `${(phase === 'idle' ? CONFIG.INITIAL_TIME : time).toFixed(1)}s`;
    if (endless && phase !== 'idle') clock = '∞';
    this.time.textContent = clock;
    this.distance.textContent = `${distanceKm.toFixed(2)} km`;
    this.speed.textContent = `${speedKmh} km/h`;

    const percent = Math.max(0, Math.min(100, (time / Math.max(maxTime, 1)) * 100));
    this.timerFill.style.width = `${percent}%`;

    const racing = phase === 'race';
    this.timerBox.classList.toggle('warn', racing && seconds <= 12 && seconds > 5);
    this.timerBox.classList.toggle('crit', racing && seconds <= 5 && time > 0);
    this.timerBox.classList.toggle('bonus', bonus);
  }
}
