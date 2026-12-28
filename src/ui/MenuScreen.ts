import { dollars } from '../config/money';
import type { DailyChallenge } from '../services/DailyChallenge';
import type { Garage } from '../services/Garage';
import { find } from './dom';
import type { Records } from './Records';

export interface RaceResult {
  won: boolean;
  km: number;
  bestKm: number;
  elapsed: number;
  fastestTime: number;
  /** Dollars picked up on the road, and for reaching the finish. */
  cash: number;
  prize: number;
  /** Dollars in the wallet afterwards. */
  total: number;
  /** Dollars for the challenge of the day, if this race did it. */
  daily: number;
  toddler: boolean;
  offerToddler: boolean;
}

/** The overlay in its four looks (garage, paused, time up, win) and the in-race controls. */
export class MenuScreen {
  private readonly menu = find('#menu');
  private readonly heading = find('#menu h1');
  private readonly message = find('#msg');
  private readonly challenge = find('#daily');
  private readonly money = find('#money');
  private readonly earned = find('#earned');
  private readonly earnedAmount = find('#earned strong');
  private readonly earnedNote = find('#earned span');
  private readonly go = find('#go');
  private readonly again = find('#again');
  private readonly toMenu = find('#toMenu');
  private readonly pad = find('#pad');
  private readonly toddler = find('#toddler');
  private readonly countdown = find('#toddlerCount');
  private readonly intro = this.message.textContent;

  constructor(
    private readonly records: Records,
    private readonly garage: Garage,
    private readonly daily: DailyChallenge,
    /** Whether Toddler Mode is on the menu. */
    private readonly toddlerMode: boolean,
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
    this.earned.hidden = true;
    this.toddler.hidden = true;
    this.menu.classList.remove('win', 'toddler-win');
    this.menu.classList.add('over', 'paused');
    this.fill('Paused', 'The clock is stopped.', 'Restart');
    this.toMenu.textContent = 'Main Menu';
    this.showOverlay();
  }

  showHome(): void {
    this.toddler.hidden = !this.toddlerMode;
    this.earned.hidden = true;
    this.refreshTotals();
    this.menu.classList.remove('win', 'over', 'paused', 'toddler-win');
    this.fill('Coast Run', this.intro, 'Start Race');
    this.showOverlay();
  }

  showResult(result: RaceResult): void {
    const { won, km, bestKm, elapsed, fastestTime, offerToddler, toddler } = result;
    // At the end of a Toddler Mode race the shark is the way to drive again.
    this.toddler.hidden = !offerToddler && !(won && toddler);
    this.refreshTotals();
    this.earned.hidden = won && toddler;
    this.earnedAmount.textContent = `+${dollars(result.cash + result.prize + result.daily)}`;
    this.earnedNote.textContent = this.describeMoney(result);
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

  refreshTotals(): void {
    this.records.refresh();
    this.money.textContent = dollars(this.garage.money);
    const { challenge, done, reward, streak } = this.daily;
    this.challenge.classList.toggle('done', done);
    this.challenge.textContent = done
      ? `Challenge done! Day ${streak}. A new one tomorrow.`
      : `Today: ${challenge.text} for ${dollars(reward)}`;
  }

  private describeMoney({ cash, prize, daily, total }: RaceResult): string {
    const parts = [
      ...(prize > 0 || daily > 0 ? [`${dollars(cash)} on the road`] : []),
      ...(prize > 0 ? [`${dollars(prize)} finish prize`] : []),
      ...(daily > 0 ? [`${dollars(daily)} challenge of the day`] : []),
    ];
    const from = parts.length > 0 ? `${parts.join(', ')}. ` : '';
    const wallet = `You have ${dollars(total)}.`;
    const next = this.garage.next();
    if (!next) return from + wallet;
    const missing = this.garage.missing(next.id);
    const goal =
      missing === 0
        ? `You can buy the ${next.name}!`
        : `${dollars(missing)} more for the ${next.name}.`;
    return `${from}${wallet} ${goal}`;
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
