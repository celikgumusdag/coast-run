import { dollars } from '../config/money';
import type { CarId } from '../rendering/cars';
import type { DailyChallenge } from '../services/DailyChallenge';
import type { Garage } from '../services/Garage';
import { find } from './dom';
import type { Records } from './Records';
import { ResultCard } from './ResultCard';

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
  private readonly result: ResultCard;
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
    carPhoto: (id: CarId) => HTMLCanvasElement,
  ) {
    this.result = new ResultCard(garage, carPhoto);
  }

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
    this.result.hide();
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
    this.result.hide();
    this.refreshTotals();
    this.menu.classList.remove('win', 'over', 'paused');
    this.fill('Coast Run', this.intro, 'Start Race');
    this.showOverlay();
  }

  showResult(result: RaceResult): void {
    const { won, previous, isRecord } = result;
    this.refreshTotals();
    this.result.show(result);
    this.menu.classList.toggle('win', won);
    this.menu.classList.add('over');

    const heading = won ? 'You win!' : 'Time is Up';
    this.fill(
      isRecord && previous > 0 ? 'New Record!' : heading,
      '',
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
