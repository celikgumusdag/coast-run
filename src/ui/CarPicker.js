import { drawCar } from '../rendering/Sprites.js';

const PAINTS = [
  ['#ffd23f', 'Yellow'],
  ['#e3132c', 'Red'],
  ['#ff7a1a', 'Orange'],
  ['#2f6bff', 'Blue'],
  ['#8ee03a', 'Lime green'],
  ['#ff4fa3', 'Pink'],
  ['#1b1b22', 'Black'],
];

const WIDTH = 220;
const HEIGHT = 120;
const SWIPE_MIN = 40;

/** Menu car preview. Swipe, use the arrow buttons or arrow keys to repaint it. */
export class CarPicker {
  constructor(root, paint, onChange) {
    this.onChange = onChange;
    this.index = Math.max(0, PAINTS.findIndex(([hex]) => hex === paint));
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.stage = root.querySelector('.car-stage');
    this.canvas = root.querySelector('canvas');
    this.name = root.querySelector('.car-name');
    this.dots = root.querySelector('.car-dots');
    this.dots.append(...PAINTS.map(() => document.createElement('i')));

    const dpr = Math.min(devicePixelRatio || 1, 2);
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
    this.index = (this.index + dir + PAINTS.length) % PAINTS.length;
    this.onChange(PAINTS[this.index][0]);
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
      // Swiping left brings the next color, as in a photo gallery.
      if (Math.abs(dx) >= SWIPE_MIN) this.step(dx < 0 ? 1 : -1);
    });
    this.stage.addEventListener('pointercancel', release);
  }

  _show() {
    const [hex, label] = PAINTS[this.index];
    this.ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawCar(this.ctx, WIDTH / 2, HEIGHT - 10, 150, hex, { isPlayer: true });
    this.name.textContent = label;
    [...this.dots.children].forEach((dot, i) => dot.classList.toggle('on', i === this.index));
  }
}
