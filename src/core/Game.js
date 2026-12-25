import { findCar } from '../rendering/cars';
import { CHECKPOINT_DIST, CONFIG, FINISH_DIST, MARKER_OFFSET, PLAYER_Z } from '../config/game';
import { LEVELS, TODDLER_STAGES } from '../config/levels';
import { PREFERS_CALM_MOTION, TOUCH_SCREEN } from '../config/device';
import { SoundController } from '../audio/SoundController';
import { StorageService } from '../services/Storage';
import { InputManager } from './InputManager.js';
import { Track } from '../entities/Track';
import { PlayerCar } from '../entities/PlayerCar';
import { TrafficManager } from '../entities/traffic/TrafficManager';
import { Renderer } from '../rendering/Renderer';
import { Hud } from '../ui/Hud';
import { MenuScreen } from '../ui/MenuScreen';
import { Records } from '../ui/Records';
import { CarPicker } from '../ui/CarPicker';
import { LevelPicker } from '../ui/LevelPicker';

export class Game {
  constructor(canvas, padElement) {
    this.storage = new StorageService();
    this.track = new Track();
    this.player = new PlayerCar(findCar(this.storage.getCar()));
    this.traffic = new TrafficManager();
    this.traffic.playerPaint = this.player.car.traffic;
    this.renderer = new Renderer(canvas, PREFERS_CALM_MOTION);
    this.records = new Records(this.storage);
    this.hud = new Hud();
    this.menu = new MenuScreen(this.records, TOUCH_SCREEN);
    this.sound = new SoundController();

    this.input = new InputManager(padElement, (action) => this.handleInputAction(action));

    this.state = 'menu';
    this.elapsed = 0;
    this.time = CONFIG.INITIAL_TIME;
    this.maxTimeRef = CONFIG.INITIAL_TIME;
    this.nextCheckpoint = CHECKPOINT_DIST;
    this.flash = 0;
    this.bonusAnim = 0;
    this.penaltyAnim = 0;
    this.markerAnim = 0;
    this.nextMarker = MARKER_OFFSET;
    this.party = false;
    this.toddler = false;
    this.countdown = 0;
    this.lastFrame = 0;

    new CarPicker(document.getElementById('garage'), this.player.car, (car) => {
      this.player.car = car;
      this.storage.setCar(car.id);
      this.traffic.playerPaint = car.traffic;
      this.traffic.reset();
    }, PREFERS_CALM_MOTION);
    this._bindButtons();
    this._initLevelPicker();
    this.reset();
    this.records.refresh();
  }

  get touch() { return this.input.touch; }
  get braking() { return Boolean(this.input.keys.down); }
  get racing() { return this.state === 'race'; }
  get paused() { return this.state === 'pause'; }
  get inRace() { return this.state !== 'menu'; }

  _initLevelPicker() {
    const saved = this.storage.getLevel();
    this.traffic.level = LEVELS[saved];
    this.traffic.reset();
    new LevelPicker(saved, (level) => {
      this.storage.setLevel(level);
      this.traffic.level = LEVELS[level];
      this.traffic.reset();
    });
  }

  _bindButtons() {
    const goBtn = document.getElementById('go');
    const againBtn = document.getElementById('again');

    goBtn.addEventListener('click', () => {
      this.start();
      goBtn.blur();
    });

    againBtn.addEventListener('click', () => {
      if (TOUCH_SCREEN) this.pause();
      else this.home();
      againBtn.blur();
    });

    const resumeBtn = document.getElementById('resume');
    resumeBtn.addEventListener('click', () => {
      this.resume();
      resumeBtn.blur();
    });

    const menuBtn = document.getElementById('toMenu');
    menuBtn.addEventListener('click', () => {
      this.home();
      menuBtn.blur();
    });

    const toddlerBtn = document.getElementById('toddler');
    toddlerBtn.addEventListener('click', () => {
      this.startToddler();
      toddlerBtn.blur();
    });

    // Any tap or key press means someone is choosing: stop the countdown.
    addEventListener('pointerdown', () => this._setCountdown(0), true);
    addEventListener('keydown', (e) => {
      if (!e.repeat) this._setCountdown(0);
    }, true);

    addEventListener('resize', () => this.renderer.resize());
  }

  handleInputAction(action) {
    switch (action) {
      case 'isPlaying': return this.state === 'race';
      case 'isMenu': return this.state === 'menu';
      case 'start': this.start(); return;
      case 'home': this.home(); return;
      case 'togglePause':
        if (this.state === 'race') this.pause();
        else this.resume();
        return;
      case 'blurPause':
        if (this.state === 'race') this.pause();
        this.sound.silence();
        return;
      case 'resumeIfPaused':
        // On touch screens only the Resume button continues the race.
        if (!TOUCH_SCREEN) this.resume();
        return;
      case 'toggleMute':
        this.sound.toggleMute();
        return;
    }
  }

  pause() {
    if (this.state !== 'race') return;
    this.state = 'pause';
    this.input.clear();
    this.sound.silence();
    if (TOUCH_SCREEN) this.menu.showPause();
  }

  resume() {
    if (this.state !== 'pause') return;
    this.state = 'race';
    this.sound.unlock();
    if (TOUCH_SCREEN) this.menu.showRace(this.input.touch, this.toddler);
  }

  _setCountdown(seconds) {
    this.countdown = seconds;
    this.menu.showCountdown(Math.ceil(seconds));
  }

  _tickCountdown(dt) {
    if (this.countdown <= 0) return;
    this._setCountdown(Math.max(0, this.countdown - dt));
    if (this.countdown === 0) this.startToddler();
  }

  // Carries on from where time ran out: no clock, no finish line.
  startToddler() {
    this._setCountdown(0);
    this.toddler = true;
    this.time = this.maxTimeRef = CONFIG.INITIAL_TIME;
    this.flash = this.bonusAnim = this.penaltyAnim = this.markerAnim = 0;
    this.nextCheckpoint = (Math.floor((this.player.pos + PLAYER_Z) / CHECKPOINT_DIST) + 1) * CHECKPOINT_DIST;
    this.input.clear();
    this.sound.stopApplause();
    this.state = 'race';
    this.sound.unlock();
    this.menu.showRace(this.input.touch, this.toddler);
  }

  get finish() {
    return this.toddler ? CONFIG.TODDLER_FINISH_KM * 1000 * CONFIG.METERS_PER_UNIT : FINISH_DIST;
  }

  _stageTraffic() {
    const [, name] = TODDLER_STAGES.findLast(([km]) => this.player.distanceKm >= km);
    const level = LEVELS[name];
    if (this.traffic.level !== level) this.traffic.setLevel(level, this.player);
  }

  reset() {
    this._setCountdown(0);
    this.toddler = false;
    this.party = false;
    this.elapsed = 0;
    this.time = CONFIG.INITIAL_TIME;
    this.maxTimeRef = CONFIG.INITIAL_TIME;
    this.nextCheckpoint = CHECKPOINT_DIST;
    this.flash = 0;
    this.bonusAnim = 0;
    this.penaltyAnim = 0;
    this.markerAnim = 0;
    this.nextMarker = MARKER_OFFSET;
    this.player.reset();
    this.traffic.level = LEVELS[this.storage.getLevel()];
    this.traffic.reset();
    this.renderer.resetCelebration();
  }

  start() {
    this.reset();
    this.sound.stopApplause();
    this.state = 'race';
    this.sound.unlock();
    this.menu.showRace(this.input.touch, this.toddler);
  }

  home() {
    this.reset();
    this.sound.stopApplause();
    this.state = 'menu';
    this.input.clear();
    this.menu.showHome();
  }

  over(won) {
    this.state = 'menu';
    const km = won ? this.finish / CONFIG.METERS_PER_UNIT / 1000 : this.player.distanceKm;
    // Toddler runs never count as records.
    const bestKm = Math.max(this.storage.getBestKm(), km);
    if (!this.toddler && km > this.storage.getBestKm()) this.storage.setBestKm(km);

    const level = this.storage.getLevel();
    let fastestTime = this.storage.getFastestTime(level);
    if (won) {
      this.party = true;
      this.sound.applause();
      if (!this.toddler) {
        fastestTime = fastestTime > 0 ? Math.min(this.elapsed, fastestTime) : this.elapsed;
        this.storage.setFastestTime(level, fastestTime);
      }
    } else {
      this.sound.disappointed();
    }

    const offerToddler = !won && this.traffic.level === LEVELS.easy;
    this.menu.showResult({
      won,
      km,
      bestKm,
      elapsed: this.elapsed,
      fastestTime,
      toddler: this.toddler,
      offerToddler,
    });
    if (offerToddler) this._setCountdown(CONFIG.TODDLER_AUTO_START);
  }

  update(dt) {
    this.player.update(dt, this.input, this.track);
    this.penaltyAnim = Math.max(0, this.penaltyAnim - dt);
    if (this.traffic.update(dt, this.player)) {
      this.sound.crash();
      if (!this.toddler) {
        this.time -= CONFIG.CRASH_PENALTY;
        this.penaltyAnim = 1;
      }
    }
    this.elapsed += dt;
    if (this.toddler) this._stageTraffic();

    const cursor = this.player.pos + PLAYER_Z;
    if (cursor >= this.finish) {
      this.over(true);
      return;
    }
    this.markerAnim = Math.max(0, this.markerAnim - dt);
    if (!this.toddler && cursor >= this.nextMarker) {
      this.nextMarker += CHECKPOINT_DIST;
      // One chance only: the car has to be in the middle as it crosses.
      if (Math.abs(this.player.x) < CONFIG.MARKER_HALF_WIDTH) {
        this.time += CONFIG.MARKER_BONUS;
        this.maxTimeRef = Math.max(this.time, this.maxTimeRef);
        this.markerAnim = 1;
        this.bonusAnim = 0.9;
      }
    }

    if (cursor >= this.nextCheckpoint) {
      this.nextCheckpoint += CHECKPOINT_DIST;
      if (!this.toddler) this.time += CONFIG.CHECKPOINT_BONUS;
      this.maxTimeRef = Math.max(this.time, CONFIG.INITIAL_TIME);
      this.flash = 1.6;
      this.bonusAnim = 0.9;
    }

    if (!this.toddler) this.time -= dt;
    this.flash -= dt;
    this.bonusAnim = Math.max(0, this.bonusAnim - dt);

    if (this.time <= 0) {
      this.time = 0;
      this.over(false);
    }
  }

  loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastFrame) / 1000);
    this.lastFrame = timestamp;

    if (this.state === 'race') this.update(dt);
    else this._tickCountdown(dt);
    this._syncSound();
    this.renderer.draw(this);
    if (this.party) this.renderer.celebrate(dt);
    this.hud.update({
      phase: this.state === 'menu' ? 'idle' : this.state === 'race' ? 'race' : 'paused',
      time: this.time,
      maxTime: this.maxTimeRef,
      endless: this.toddler,
      bonus: this.bonusAnim > 0,
      distanceKm: this.player.distanceKm,
      speedKmh: this.player.speedKmh,
    });

    requestAnimationFrame((t) => this.loop(t));
  }

  _syncSound() {
    if (this.state !== 'race') {
      this.sound.silence();
      return;
    }
    const { keys } = this.input;
    this.sound.update({
      car: this.player.car.id,
      speed: this.player.speed,
      gas: Boolean(keys.up) || (this.touch && !keys.down),
      braking: Boolean(keys.down),
    });
  }

  run() {
    requestAnimationFrame((t) => this.loop(t));
  }
}
