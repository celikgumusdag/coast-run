import { find } from './dom';
import type { Records } from './Records';

export interface RaceResult {
  won: boolean;
  km: number;
  bestKm: number;
  elapsed: number;
  fastestTime: number;
  toddler: boolean;
  offerToddler: boolean;
}

/** The overlay in its four looks (garage, paused, time up, win) and the in-race controls. */
export class MenuScreen {
  private readonly menu = find('#menu');
  private readonly heading = find('#menu h1');
  private readonly message = find('#msg');
  private readonly go = find('#go');
  private readonly again = find('#again');
  private readonly toMenu = find('#toMenu');
  private readonly pad = find('#pad');
  private readonly toddler = find('#toddler');
  private readonly countdown = find('#toddlerCount');
  private readonly intro = this.message.textContent;

  constructor(
    private readonly records: Records,
    private readonly touchScreen: boolean,
  ) {}

  /** Seconds left before Toddler Mode starts; 0 hides the number. */
  showCountdown(seconds: number): void {
    this.countdown.hidden = seconds <= 0;
    this.countdown.textContent = String(seconds);
  }

  /** Hides the touch buttons from view; they keep working where they were. */
  setPadInvisible(invisible: boolean): void {
    this.pad.classList.toggle('invisible', invisible);
  }

  showRace(touch: boolean, toddler: boolean): void {
    this.pad.classList.toggle('toddler', toddler);
    this.toddler.hidden = true;
    this.menu.classList.remove('over', 'paused', 'toddler-win');
    this.menu.hidden = true;
    this.again.textContent = this.touchScreen ? 'Pause' : 'Restart (R)';
    this.pad.hidden = !touch;
    this.again.hidden = false;
  }

  /** Touch screens get a panel with Resume and Restart while paused. */
  showPause(): void {
    this.toddler.hidden = true;
    this.menu.classList.remove('win', 'toddler-win');
    this.menu.classList.add('over', 'paused');
    this.fill('Paused', 'The clock is stopped.', 'Restart');
    this.toMenu.textContent = 'Main Menu';
    this.showOverlay();
  }

  showHome(): void {
    this.toddler.hidden = false;
    this.records.refresh();
    this.menu.classList.remove('win', 'over', 'paused', 'toddler-win');
    this.fill('Coast Run', this.intro, 'Start Race');
    this.showOverlay();
  }

  showResult({ won, km, bestKm, elapsed, fastestTime, offerToddler, toddler }: RaceResult): void {
    // At the end of a Toddler Mode race the shark is the way to drive again.
    this.toddler.hidden = !offerToddler && !(won && toddler);
    this.records.refresh();
    this.menu.classList.toggle('win', won);
    this.menu.classList.toggle('over', !won);
    // One big button for the child, and a small way out for a parent.
    this.menu.classList.toggle('toddler-win', won && toddler);

    let message = `You drove ${km.toFixed(2)} km. Your best is ${bestKm.toFixed(2)} km.`;
    if (won) {
      message = toddler
        ? `You drove all ${km.toFixed(0)} km in Toddler Mode!`
        : `You crossed the finish line in ${elapsed.toFixed(1)} s. Your fastest is ${fastestTime.toFixed(1)} s.`;
    }
    this.fill(won ? 'You win!' : 'Time is Up', message, won ? 'Race Again' : 'Restart');
    this.toMenu.textContent = 'Menu';
    this.showOverlay();
    this.menu.scrollTop = 0;
  }

  private fill(heading: string, message: string, action: string): void {
    this.heading.textContent = heading;
    this.message.textContent = message;
    this.go.textContent = action;
  }

  private showOverlay(): void {
    this.menu.hidden = false;
    this.pad.hidden = true;
    this.again.hidden = true;
  }
}
