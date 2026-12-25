import { CONFIG } from '../config/game';
import { TOUCH_SCREEN } from '../config/device';

export class HudController {
  constructor(storage) {
    this.storage = storage;
    this.el = {
      time: document.getElementById('time'),
      dist: document.getElementById('dist'),
      spd: document.getElementById('spd'),
      timerBox: document.getElementById('timerBox'),
      timerFill: document.getElementById('timerFill'),
      menu: document.getElementById('menu'),
      msg: document.getElementById('msg'),
      heading: document.querySelector('#menu h1'),
      go: document.getElementById('go'),
      again: document.getElementById('again'),
      toMenu: document.getElementById('toMenu'),
      pad: document.getElementById('pad'),
      toddler: document.getElementById('toddler'),
      count: document.getElementById('toddlerCount'),
      fastest: document.querySelectorAll('[data-fastest]'),
    };
    this.introText = this.el.msg.textContent;
  }

  refreshRecords() {
    // A level is listed only once it has been finished.
    for (const el of this.el.fastest) {
      const time = this.storage.getFastestTime(el.dataset.fastest);
      el.parentElement.hidden = time <= 0;
      el.textContent = `${time.toFixed(1)} s`;
    }
  }

  syncHud(game) {
    const { state, time, maxTimeRef, bonusAnim, player, toddler } = game;
    const sec = Math.ceil(time);

    this.el.time.textContent = state === 'menu' ? `${CONFIG.INITIAL_TIME.toFixed(1)}s` : `${time.toFixed(1)}s`;
    if (toddler && state !== 'menu') this.el.time.textContent = '∞';
    this.el.dist.textContent = `${player.distanceKm.toFixed(2)} km`;
    this.el.spd.textContent = `${player.speedKmh} km/h`;

    const pct = Math.max(0, Math.min(100, (time / Math.max(maxTimeRef, 1)) * 100));
    this.el.timerFill.style.width = `${pct}%`;

    this.el.timerBox.classList.toggle('warn', state === 'race' && sec <= 12 && sec > 5);
    this.el.timerBox.classList.toggle('crit', state === 'race' && sec <= 5 && time > 0);
    this.el.timerBox.classList.toggle('bonus', bonusAnim > 0);
  }

  // Seconds left before Toddler Mode starts; 0 hides the number.
  showCountdown(seconds) {
    this.el.count.hidden = seconds <= 0;
    this.el.count.textContent = seconds;
  }

  showRace(touch, toddler = false) {
    this.el.pad.classList.toggle('toddler', toddler);
    this.el.toddler.hidden = true;
    this.el.menu.classList.remove('over', 'paused');
    this.el.menu.hidden = true;
    this.el.again.textContent = TOUCH_SCREEN ? 'Pause' : 'Restart (R)';
    this.el.pad.hidden = !touch;
    this.el.again.hidden = false;
  }

  // Touch screens get a panel with Resume and Restart while paused.
  showPause() {
    this.el.toddler.hidden = true;
    this.el.menu.classList.remove('win');
    this.el.menu.classList.add('over', 'paused');
    this.el.heading.textContent = 'Paused';
    this.el.msg.textContent = 'The clock is stopped.';
    this.el.go.textContent = 'Restart';
    this.el.toMenu.textContent = 'Main Menu';
    this.el.menu.hidden = false;
    this.el.pad.hidden = true;
    this.el.again.hidden = true;
  }

  showHome() {
    this.el.toddler.hidden = true;
    this.refreshRecords();
    this.el.menu.classList.remove('win', 'over', 'paused');
    this.el.heading.textContent = 'Coast Run';
    this.el.msg.textContent = this.introText;
    this.el.go.textContent = 'Start Race';
    this.el.menu.hidden = false;
    this.el.pad.hidden = true;
    this.el.again.hidden = true;
  }

  showGameOver({ won, km, bestKm, elapsed, fastestTime, offerToddler, toddler }) {
    this.el.toddler.hidden = !offerToddler;
    this.refreshRecords();
    if (won) {
      this.el.menu.classList.add('win');
      this.el.heading.textContent = 'You win!';
      this.el.msg.textContent = toddler
        ? `You drove all ${km.toFixed(0)} km in Toddler Mode!`
        : `You crossed the finish line in ${elapsed.toFixed(1)} s. Your fastest is ${fastestTime.toFixed(1)} s.`;
    } else {
      this.el.menu.classList.remove('win');
      this.el.heading.textContent = 'Time is Up';
      this.el.msg.textContent = `You drove ${km.toFixed(2)} km. Your best is ${bestKm.toFixed(2)} km.`;
    }
    this.el.menu.classList.toggle('over', !won);
    this.el.toMenu.textContent = 'Menu';
    this.el.go.textContent = won ? 'Race Again' : 'Restart';
    this.el.menu.hidden = false;
    this.el.pad.hidden = true;
    this.el.again.hidden = true;
    this.el.menu.scrollTop = 0;
  }
}
