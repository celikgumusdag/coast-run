import { CONFIG, FINISH_DIST } from '../config/game';
import { dollars, PRICES } from '../config/money';
import type { CarId } from '../rendering/cars';
import type { Garage } from '../services/Garage';
import { find } from './dom';
import type { RaceResult } from './MenuScreen';

const FINISH_KM = FINISH_DIST / CONFIG.METERS_PER_UNIT / 1000;

/** Seconds left that earn the second and third star. */
const STARS = [15, 35] as const;

const ICONS = {
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9.5 2.5h5"/>',
  flag: '<path d="M5 22V3M5 4h13l-2.5 4.5L18 13H5"/>',
  road: '<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>',
  star: '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8z"/>',
} as const;

const icon = (name: keyof typeof ICONS) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const minutes = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** The end of a race in pictures: stars, two big numbers, where the money came from and the next car. */
export class ResultCard {
  private readonly root = find('#result');
  private readonly stars = find('.stars', this.root);
  private readonly tiles = find('.tiles', this.root);
  private readonly amount = find('#earned strong', this.root);
  private readonly chips = find('.chips', this.root);
  private readonly goal = find('.goal', this.root);
  private readonly canvas = find<HTMLCanvasElement>('canvas', this.goal);
  private readonly goalName = find('.goal b', this.root);
  private readonly goalBar = find('.goal i', this.root);
  private readonly goalText = find('.goal span', this.root);

  constructor(
    private readonly garage: Garage,
    private readonly carPhoto: (id: CarId) => HTMLCanvasElement,
  ) {}

  hide(): void {
    this.root.hidden = true;
  }

  show(result: RaceResult): void {
    this.root.hidden = false;
    this.showStars(result);
    this.showTiles(result);
    this.showMoney(result);
    this.showGoal(result.total);
  }

  private showStars({ won, left }: RaceResult): void {
    this.stars.hidden = !won;
    const count = 1 + STARS.filter((seconds) => left >= seconds).length;
    this.stars.ariaLabel = `${count} of 3 stars`;
    for (const [i, star] of [...this.stars.children].entries()) {
      star.classList.toggle('on', i < count);
    }
  }

  private showTiles({ won, km, elapsed, left, previous, isRecord }: RaceResult): void {
    const before = (value: string) => (previous > 0 ? `${isRecord ? 'was' : 'best'} ${value}` : '');
    const tiles = won
      ? [
          tile('clock', `${left.toFixed(1)} s`, 'left', before(`${previous.toFixed(1)} s`)),
          tile('flag', minutes(elapsed), 'race time', ''),
        ]
      : [
          tile(
            'road',
            `${km.toFixed(2)} km`,
            `of ${FINISH_KM} km`,
            before(`${previous.toFixed(2)} km`),
            km / FINISH_KM,
          ),
        ];
    this.tiles.innerHTML = tiles.join('');
  }

  private showMoney({ cash, prize, timePrize, daily }: RaceResult): void {
    this.amount.textContent = `+${dollars(cash + prize + timePrize + daily)}`;
    const parts = [
      ['road', 'Road', cash],
      ['flag', 'Finish', prize],
      ['clock', 'Time', timePrize],
      ['star', 'Daily', daily],
    ] as const;
    this.chips.innerHTML = parts
      .filter(([, , money]) => money > 0)
      .map(
        ([name, label, money]) =>
          `<li>${icon(name)}<b>${dollars(money)}</b><small>${label}</small></li>`,
      )
      .join('');
  }

  /** The next car to save for, and how far along the money is. */
  private showGoal(total: number): void {
    const next = this.garage.next();
    this.goal.hidden = !next;
    if (!next) return;
    const ctx = this.canvas.getContext('2d');
    ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx?.drawImage(this.carPhoto(next.id), 0, 0);
    const missing = this.garage.missing(next.id);
    this.goal.classList.toggle('ready', missing === 0);
    this.goalName.textContent = next.name;
    this.goalBar.style.setProperty('--share', String(Math.min(1, total / PRICES[next.id])));
    this.goalText.textContent =
      missing === 0 ? 'Ready to buy!' : `${dollars(total)} / ${dollars(PRICES[next.id])}`;
  }
}

function tile(
  name: keyof typeof ICONS,
  value: string,
  label: string,
  note: string,
  share?: number,
): string {
  const bar = share === undefined ? '' : `<i style="--share:${Math.min(1, share)}"></i>`;
  return `<div class="tile">${icon(name)}<b>${value}</b><span>${label}</span>${note && `<small>${note}</small>`}${bar}</div>`;
}
