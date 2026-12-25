const KEY_MAP = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
});

export class InputManager {
  constructor(padElement, onAction) {
    this.padElement = padElement;
    this.onAction = onAction;
    this.keys = Object.create(null);
    this.touch = false;
    this.kbElements = [...document.querySelectorAll('.kb kbd[data-key]')];
    this._bindEvents();
  }

  _bindEvents() {
    addEventListener('keydown', (e) => {
      const mapped = KEY_MAP[e.code];
      if (mapped && this.onAction('isPlaying')) {
        this.keys[mapped] = true;
        e.preventDefault();
      }

      const extra = {};
      if (e.code === 'Space') extra.Space = true;
      if (e.code === 'KeyP') extra.KeyP = true;
      if (e.code === 'KeyR') extra.KeyR = true;
      this.syncKeyVisuals(extra);

      if (e.code === 'Space' && this.onAction('isMenu')) {
        e.preventDefault();
        if (!e.repeat) this.onAction('start');
      }
      if (e.code === 'KeyR' && !this.onAction('isMenu') && !e.ctrlKey && !e.metaKey) {
        this.onAction('home');
      }
      if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) {
        this.onAction('toggleMute');
      }
      if (e.code === 'KeyP' && !this.onAction('isMenu')) {
        this.onAction('togglePause');
      }
    });

    addEventListener('keyup', (e) => {
      const mapped = KEY_MAP[e.code];
      if (mapped) this.keys[mapped] = false;
      this.syncKeyVisuals();
    });

    addEventListener('blur', () => {
      this.clear();
      this.onAction('blurPause');
    });

    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        this.touch = true;
      }
      this.onAction('resumeIfPaused');
      if (e.pointerType === 'touch' && this.onAction('isPlaying')) this.padElement.hidden = false;
    });

    for (const btn of this.padElement.children) {
      const set = (pressed) => () => {
        this.keys[btn.dataset.k] = pressed;
      };
      btn.addEventListener('pointerdown', set(true));
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
        btn.addEventListener(ev, set(false));
      }
    }
  }

  clear() {
    for (const k in this.keys) this.keys[k] = false;
    this.syncKeyVisuals();
  }

  syncKeyVisuals(extra = {}) {
    for (const el of this.kbElements) {
      const key = el.dataset.key;
      el.classList.toggle('active', Boolean(this.keys[key] || extra[key]));
    }
  }
}
