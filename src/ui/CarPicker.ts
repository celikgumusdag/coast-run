import { dollars, PRICES } from '../config/money';
import { BARS } from '../config/stats';
import { CARS, type Car, type CarId } from '../rendering/cars';
import { Studio } from '../rendering/Studio';
import type { Garage } from '../services/Garage';
import { find, findAll, onClick } from './dom';

const WIDTH = 720;
const HEIGHT = 440;
const SWIPE_MIN = 40;

/**
 * Menu car preview. Swipe, use the arrow buttons or arrow keys to change cars.
 * Cars for sale can be looked at; only your own are chosen.
 */
export class CarPicker {
  private index: number;
  /** The car the next race starts in. */
  private driven: Car;
  private readonly stage: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly name: HTMLElement;
  private readonly lock: HTMLElement;
  private readonly price: HTMLElement;
  private readonly buy: HTMLButtonElement;
  private readonly stats: HTMLElement;
  private readonly dots: HTMLElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly studio = new Studio(WIDTH, HEIGHT);

  constructor(
    root: HTMLElement,
    private readonly garage: Garage,
    selected: Car,
    private readonly onChange: (car: Car) => void,
    private readonly calmMotion = false,
    private readonly onBuy: () => void = () => {},
  ) {
    this.driven = selected;
    this.index = CARS.indexOf(selected);
    this.stage = find('.car-stage', root);
    this.canvas = find<HTMLCanvasElement>('canvas', root);
    this.name = find('.car-name', root);
    this.lock = find('.car-lock', root);
    this.price = find('.car-lock span', root);
    this.buy = find<HTMLButtonElement>('.car-buy', root);
    this.stats = find('.car-stats', root);
    onClick(this.buy, () => this.buySelected());
    this.dots = find('.car-dots', root);
    this.dots.append(...CARS.map(() => document.createElement('i')));

    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw on a canvas');
    this.ctx = ctx;

    for (const button of findAll('[data-step]', root)) {
      button.addEventListener('click', () => this.step(Number(button.dataset.step)));
    }
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.step(-1);
      if (e.key === 'ArrowRight') this.step(1);
    });
    this.bindSwipe();
    this.show();
    // The nearest cars first: those are one tap away.
    const near = CARS.map((_, i) => (i % 2 ? (i + 1) / 2 : CARS.length - i / 2));
    void this.studio.prepare(
      near.flatMap((away) => CARS[(this.index + away) % CARS.length]?.id ?? []),
      () => this.stage.offsetParent === null,
    );
  }

  /** The picture of a car, as the garage shows it. */
  photo(id: CarId): HTMLCanvasElement {
    return this.studio.photo(id);
  }

  step(direction: number): void {
    this.index = (this.index + direction + CARS.length) % CARS.length;
    if (this.garage.owns(this.selected.id)) {
      this.driven = this.selected;
      this.onChange(this.selected);
    }
    this.show();
    // The new car drives in from the side it was pulled from.
    if (!this.calmMotion) {
      this.canvas.animate(
        [
          { transform: `translateX(${direction * 60}px)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 150, easing: 'ease-out' },
      );
    }
  }

  /** Leaves a car for sale for the one that is about to race. */
  showDriven(): void {
    this.index = CARS.indexOf(this.driven);
    this.show();
  }

  /** Money and cars may have changed. */
  refresh(): void {
    this.show();
  }

  private buySelected(): void {
    if (!this.garage.buy(this.selected.id)) return;
    this.driven = this.selected;
    this.onChange(this.selected);
    this.onBuy();
    this.show();
  }

  private showStats(): void {
    const { stats } = this.selected;
    const limit = document.createElement('strong');
    limit.textContent = `Top speed ${stats.speed} km/h`;
    this.stats.replaceChildren(
      limit,
      ...BARS.map(([key, label]) => {
        const row = document.createElement('span');
        row.textContent = label;
        const bar = document.createElement('i');
        bar.role = 'img';
        bar.ariaLabel = `${stats[key]} of 5`;
        bar.style.setProperty('--value', String(stats[key]));
        row.append(bar);
        return row;
      }),
    );
  }

  private get selected(): Car {
    return CARS[this.index] ?? CARS[0];
  }

  private bindSwipe(): void {
    let startX: number | null = null;
    const release = () => {
      startX = null;
      this.canvas.style.translate = '';
    };

    this.stage.addEventListener('pointerdown', (e) => {
      // Capturing the pointer would take the click away from the Buy button.
      if (!e.isPrimary || (e.target as Element).closest('button')) return;
      startX = e.clientX;
      this.stage.setPointerCapture(e.pointerId);
    });
    this.stage.addEventListener('pointermove', (e) => {
      if (startX !== null) this.canvas.style.translate = `${e.clientX - startX}px`;
    });
    this.stage.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      release();
      // Swiping left brings the next car, as in a photo gallery.
      if (Math.abs(dx) >= SWIPE_MIN) this.step(dx < 0 ? 1 : -1);
    });
    this.stage.addEventListener('pointercancel', release);
  }

  private show(): void {
    this.ctx.clearRect(0, 0, WIDTH, HEIGHT);
    this.ctx.drawImage(this.studio.photo(this.selected.id), 0, 0);
    this.name.textContent = this.selected.name;
    const locked = !this.garage.owns(this.selected.id);
    this.stage.classList.toggle('locked', locked);
    this.lock.hidden = !locked;
    const { id } = this.selected;
    const missing = this.garage.missing(id);
    this.price.hidden = missing === 0;
    this.price.textContent = `${dollars(missing)} to go`;
    this.buy.disabled = missing > 0;
    this.buy.textContent = `Buy ${dollars(PRICES[id])}`;
    this.showStats();
    for (const [i, dot] of [...this.dots.children].entries()) {
      dot.classList.toggle('on', i === this.index);
      dot.classList.toggle('locked', !this.garage.owns((CARS[i] ?? CARS[0]).id));
    }
  }
}
