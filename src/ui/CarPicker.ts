import { CARS, type Car } from '../rendering/cars';
import { drawPlayerCar } from '../rendering/cars/drawPlayerCar';
import { find, findAll } from './dom';

const WIDTH = 220;
const HEIGHT = 155;
const SWIPE_MIN = 40;

/** Menu car preview. Swipe, use the arrow buttons or arrow keys to change cars. */
export class CarPicker {
  private index: number;
  private readonly stage: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly name: HTMLElement;
  private readonly dots: HTMLElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    root: HTMLElement,
    selected: Car,
    private readonly onChange: (car: Car) => void,
    private readonly calmMotion = false,
  ) {
    this.index = CARS.indexOf(selected);
    this.stage = find('.car-stage', root);
    this.canvas = find<HTMLCanvasElement>('canvas', root);
    this.name = find('.car-name', root);
    this.dots = find('.car-dots', root);
    this.dots.append(...CARS.map(() => document.createElement('i')));

    const dpr = Math.min(devicePixelRatio || 1, 3);
    this.canvas.width = WIDTH * dpr;
    this.canvas.height = HEIGHT * dpr;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw on a canvas');
    this.ctx = ctx;
    this.ctx.scale(dpr, dpr);

    for (const button of findAll('[data-step]', root)) {
      button.addEventListener('click', () => this.step(Number(button.dataset.step)));
    }
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.step(-1);
      if (e.key === 'ArrowRight') this.step(1);
    });
    this.bindSwipe();
    this.show();
  }

  step(direction: number): void {
    this.index = (this.index + direction + CARS.length) % CARS.length;
    this.onChange(this.selected);
    this.show();
    // The new car drives in from the side it was pulled from.
    if (!this.calmMotion) {
      this.canvas.animate(
        [
          { transform: `translateX(${direction * 60}px)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 220, easing: 'ease-out' },
      );
    }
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
      if (!e.isPrimary) return;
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
    drawPlayerCar(this.ctx, WIDTH / 2, HEIGHT - 7, 140, this.selected);
    this.name.textContent = this.selected.name;
    for (const [i, dot] of [...this.dots.children].entries()) {
      dot.classList.toggle('on', i === this.index);
    }
  }
}
