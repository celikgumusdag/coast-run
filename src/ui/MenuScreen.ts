import { dollars } from '../config/money';
import type { DailyChallenge } from '../services/DailyChallenge';
import type { Garage } from '../services/Garage';
import { find } from './dom';
import type { Records } from './Records';

export interface RaceResult {
  won: boolean;
  km: number;
  elapsed: number;
  /** Seconds left on the clock. */
  left: number;
  /** The best before this race: seconds left after a win, otherwise kilometres. */
  previous: number;
  isRecord: boolean;
  /** Dollars picked up on the road, and for reaching the finish. */
  cash: number;
  prize: number;
  /** Dollars for the time left at the finish. */
  timePrize: number;
  /** Dollars in the wallet afterwards. */
  total: number;
  /** Dollars for the challenge of the day, if this race did it. */
  daily: number;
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
  private readonly intro = this.message.textContent;

  constructor(
    private readonly records: Records,
    private readonly garage: Garage,
    private readonly daily: DailyChallenge,
    private readonly touchScreen: boolean,
  ) {}

  /** Hides the touch buttons from view; they keep working where they were. */
  setPadInvisible(invisible: boolean): void {
    this.pad.classList.toggle('invisible', invisible);
  }

  showRace(touch: boolean): void {
    this.menu.classList.remove('over', 'paused');
    this.menu.hidden = true;
    this.again.textContent = this.touchScreen ? 'Pause' : 'Restart (R)';
    this.pad.hidden = !touch;
    this.again.hidden = false;
  }

  /** Touch screens get a panel with Resume and Restart while paused. */
  showPause(unsaved: number): void {
    this.earned.hidden = true;
    this.menu.classList.remove('win');
    this.menu.classList.add('over', 'paused');
    const message =
      unsaved > 0
        ? `${dollars(unsaved)} is not in the garage yet: reach a checkpoint or finish the race.`
        : 'The clock is stopped.';
    this.fill('Paused', message, 'Restart');
    this.toMenu.textContent = 'Main Menu';
    this.showOverlay();
  }

  showHome(): void {
    this.earned.hidden = true;
    this.refreshTotals();
    this.menu.classList.remove('win', 'over', 'paused');
    this.fill('Coast Run', this.intro, 'Start Race');
    this.showOverlay();
  }

  showResult(result: RaceResult): void {
    const { won, previous, isRecord } = result;
    const beaten = isRecord && previous > 0;
    this.refreshTotals();
    this.earned.hidden = false;
    this.earnedAmount.textContent = `+${dollars(result.cash + result.prize + result.timePrize + result.daily)}`;
    this.earnedNote.textContent = this.describeMoney(result);
    this.menu.classList.toggle('win', won);
    this.menu.classList.add('over');

    const heading = won ? 'You win!' : 'Time is Up';
    this.fill(
      beaten ? 'New Record!' : heading,
      this.describeRace(result),
      won ? 'Race Again' : 'Restart',
    );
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

  /** How this race went, next to the best one. */
  private describeRace({ won, km, elapsed, left, previous, isRecord }: RaceResult): string {
    const show = (value: number) => (won ? `${value.toFixed(1)} s left` : `${value.toFixed(2)} km`);
    const race = won
      ? `This race: ${elapsed.toFixed(1)} s, with ${show(left)} on the clock.`
      : `This race: ${show(km)}.`;
    if (previous === 0) return race;
    return `${race} ${isRecord ? 'Your best was' : 'Your best is'} ${show(previous)}.`;
  }

  private describeMoney({ cash, prize, timePrize, left, daily, total }: RaceResult): string {
    const parts = [
      ...(prize > 0 || daily > 0 ? [`${dollars(cash)} on the road`] : []),
      ...(prize > 0 ? [`${dollars(prize)} finish prize`] : []),
      ...(timePrize > 0 ? [`${dollars(timePrize)} for ${Math.floor(left)} s left`] : []),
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
