import { CARS } from '../rendering/cars';
import { drawPlayerCar } from '../rendering/cars/drawPlayerCar';

const WIDTH = 220;
const HEIGHT = 155;
const SWIPE_MIN = 40;

/** Menu car preview. Swipe, use the arrow buttons or arrow keys to change cars. */
export class CarPicker {
  constructor(root, carId, onChange) {
    this.onChange = onChange;
    this.index = Math.max(0, CARS.findIndex((car) => car.id === carId));
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.stage = root.querySelector('.car-stage');
    this.canvas = root.querySelector('canvas');
    this.name = root.querySelector('.car-name');
    this.dots = root.querySelector('.car-dots');
    this.dots.append(...CARS.map(() => document.createElement('i')));

    const dpr = Math.min(devicePixelRatio || 1, 3);
    this.canvas.width = WIDTH * dpr;
    this.canvas.height = HEIGHT * dpr;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.scale(dpr, dpr);

    for (const btn of root.querySelectorAll('[data-step]')) {
      btn.addEventListener('click', () => this.step(Number(btn.dataset.step)));
    }
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.step(-1);
      if (e.key === 'ArrowRight') this.step(1);
    });
    this._bindSwipe();
    this._show();
  }

  step(dir) {
    this.index = (this.index + dir + CARS.length) % CARS.length;
    this.onChange(CARS[this.index]);
    this._show();
    // The new car drives in from the side it was pulled from.
    if (!this.calm) {
      this.canvas.animate(
        [{ transform: `translateX(${dir * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 220, easing: 'ease-out' }
      );
    }
  }

  _bindSwipe() {
    let startX = null;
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

  _show() {
    const car = CARS[this.index];
    this.ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawPlayerCar(this.ctx, WIDTH / 2, HEIGHT - 7, 140, car);
    this.name.textContent = car.name;
    [...this.dots.children].forEach((dot, i) => dot.classList.toggle('on', i === this.index));
  }
}
