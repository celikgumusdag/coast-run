import type { SoundController } from '../audio/SoundController';
import { CONFIG, PLAYER_Z } from '../config/game';
import { LEVELS, type LevelName } from '../config/levels';
import { CLOSE_PASS, COIN_VALUE, PRIZES } from '../config/money';
import { Coins } from '../entities/Coins';
import type { PlayerCar } from '../entities/PlayerCar';
import type { Track } from '../entities/Track';
import type { TrafficManager } from '../entities/traffic/TrafficManager';
import type { GameCommands } from '../input/GameCommands';
import type { InputController } from '../input/InputController';
import { ClassicMode } from '../modes/ClassicMode';
import type { GameMode } from '../modes/GameMode';
import { ToddlerMode } from '../modes/ToddlerMode';
import type { Car } from '../rendering/cars';
import type { Renderer } from '../rendering/Renderer';
import type { Scene } from '../rendering/Scene';
import type { DailyChallenge } from '../services/DailyChallenge';
import type { Garage } from '../services/Garage';
import { recordRace } from '../services/RecordKeeper';
import type { StorageService } from '../services/Storage';
import type { GameState } from '../states/GameState';
import { MenuState } from '../states/MenuState';
import { PausedState } from '../states/PausedState';
import { RaceState } from '../states/RaceState';
import type { Hud } from '../ui/Hud';
import { Countdown } from './Countdown';
import type { GameBus } from './events';
import { RaceSession } from './RaceSession';

/** Everything the game is built from; supplied by `main.ts`. */
export interface GameDependencies {
  bus: GameBus;
  storage: StorageService;
  garage: Garage;
  daily: DailyChallenge;
  /** Whether Toddler Mode may be offered. */
  toddlerMode: boolean;
  player: PlayerCar<Car>;
  track: Track;
  traffic: TrafficManager;
  input: InputController;
  renderer: Renderer;
  hud: Hud;
  sound: SoundController;
  touchScreen: boolean;
}

/** Coordinates the current screen (state) and rule set (mode). */
export class Game implements Scene, GameCommands {
  readonly player: PlayerCar<Car>;
  readonly track: Track;
  readonly traffic: TrafficManager;
  readonly coins = new Coins();
  readonly input: InputController;
  readonly sound: SoundController;
  readonly touchScreen: boolean;

  private readonly bus: GameBus;
  private readonly storage: StorageService;
  private readonly garage: Garage;
  private readonly daily: DailyChallenge;
  private readonly toddlerMode: boolean;
  private readonly renderer: Renderer;
  private readonly hud: Hud;
  private readonly countdown: Countdown;

  private readonly modes = { classic: new ClassicMode(), toddlerMode: new ToddlerMode() };
  private readonly states = {
    menu: new MenuState(this),
    race: new RaceState(this),
    paused: new PausedState(this),
  };

  private state: GameState = this.states.menu;
  private mode: GameMode = this.modes.classic;
  private session = new RaceSession();

  constructor(deps: GameDependencies) {
    this.bus = deps.bus;
    this.storage = deps.storage;
    this.garage = deps.garage;
    this.daily = deps.daily;
    this.toddlerMode = deps.toddlerMode;
    this.player = deps.player;
    this.track = deps.track;
    this.traffic = deps.traffic;
    this.input = deps.input;
    this.renderer = deps.renderer;
    this.hud = deps.hud;
    this.sound = deps.sound;
    this.touchScreen = deps.touchScreen;
    this.countdown = new Countdown((seconds) => this.bus.emit('countdown', seconds));

    this.traffic.playerPaint = this.player.car.traffic;
    this.reset();
  }

  // --- what the renderer reads ---
  get racing() {
    return this.state === this.states.race;
  }
  get paused() {
    return this.state === this.states.paused;
  }
  get inRace() {
    return this.state !== this.states.menu;
  }
  get toddler() {
    return this.mode.endless;
  }
  get finish() {
    return this.mode.finish;
  }
  get touch() {
    return this.input.touch;
  }
  get elapsed() {
    return this.session.elapsed;
  }
  get flash() {
    return this.session.flash;
  }
  get penaltyAnim() {
    return this.session.penaltyAnim;
  }
  get markerAnim() {
    return this.session.markerAnim;
  }
  get cashPop() {
    return this.session.cashPop;
  }
  get cashAnim() {
    return this.session.cashAnim;
  }
  get closeAnim() {
    return this.session.closeAnim;
  }
  get nextMarker() {
    return this.session.nextMarker;
  }
  get nextCheckpoint() {
    return this.session.nextCheckpoint;
  }

  // --- commands ---
  isPlaying(): boolean {
    return this.racing;
  }

  isIdle(): boolean {
    return !this.inRace;
  }

  /** A fresh race; restarting a Toddler Mode run stays in Toddler Mode. */
  start(): void {
    this.reset(this.toddler ? this.modes.toddlerMode : this.modes.classic);
    this.enterRace();
  }

  /**
   * No clock, no finish line until 10 km. Carries on from where time ran out;
   * from the home screen it is a fresh race.
   */
  startToddler(): void {
    this.countdown.cancel();
    if (this.session.time > 0) {
      this.reset(this.modes.toddlerMode);
    } else {
      this.mode = this.modes.toddlerMode;
      this.session.continueFrom(this.player.pos + PLAYER_Z);
      this.modes.toddlerMode.startFrom(this.player.pos + PLAYER_Z);
    }
    this.input.clear();
    this.enterRace();
  }

  home(): void {
    this.reset();
    this.state = this.states.menu;
    this.input.clear();
    this.bus.emit('returnedHome', undefined);
  }

  pause(): void {
    if (!this.racing) return;
    this.state = this.states.paused;
    this.input.clear();
    this.bus.emit('paused', undefined);
  }

  resume(): void {
    if (!this.paused) return;
    this.state = this.states.race;
    this.bus.emit('resumed', { touch: this.touch, toddler: this.toddler });
  }

  togglePause(): void {
    this.state.togglePause();
  }

  toggleMute(): void {
    this.sound.toggleMute();
  }

  blur(): void {
    this.state.blur();
    this.sound.silence();
  }

  pointerDown(): void {
    this.state.pointerDown();
  }

  cancelCountdown(): void {
    this.countdown.cancel();
  }

  selectCar(car: Car): void {
    this.player.car = car;
    this.storage.setCar(car.id);
    // The next race lines up new traffic; doing it here would slow the picker down.
    this.traffic.playerPaint = car.traffic;
  }

  selectLevel(level: LevelName): void {
    this.storage.setLevel(level);
    this.traffic.level = LEVELS[level];
    this.traffic.reset();
  }

  resize(): void {
    this.renderer.resize();
  }

  // --- the frame ---
  frame(dt: number): void {
    this.state.update(dt);
    this.state.syncSound();
    // Timed races only: Toddler Mode always shows its fish.
    const learned = this.session.checkpointsPassed >= CONFIG.PAD_VISIBLE_CHECKPOINTS;
    this.bus.emit('padInvisible', learned && !this.toddler);
    this.renderer.draw(this);
    if (this.session.celebrating) this.renderer.celebrate(dt);
    this.hud.update({
      phase: this.state.phase,
      time: this.session.time,
      maxTime: this.session.maxTime,
      endless: this.toddler,
      bonus: this.session.bonusAnim > 0,
      distanceKm: this.player.distanceKm,
      speedKmh: this.player.speedKmh,
      cash: this.session.cash,
      nos: this.player.nos,
      burning: this.player.burning,
    });
  }

  tickCountdown(dt: number): void {
    if (this.countdown.tick(dt)) this.startToddler();
  }

  drive(dt: number): void {
    const from = this.player.pos + PLAYER_Z;
    const { burning } = this.player;
    const outcome = this.mode.step(dt, this.session, {
      player: this.player,
      track: this.track,
      traffic: this.traffic,
      input: this.input,
      onCrash: () => {
        this.session.crashes++;
        this.bus.emit('crashed', undefined);
      },
    });
    if (this.player.burning && !burning) this.session.nosUses++;
    this.collectMoney(from);
    if (outcome) this.endRace(outcome === 'won');
  }

  private collectMoney(from: number): void {
    const count = this.coins.collect(from, this.player.pos + PLAYER_Z, this.player.x);
    // Nobody has to be taught to drive close to other cars in Toddler Mode.
    const close = this.toddler ? 0 : this.traffic.closePasses;
    if (close > 0) this.session.closeAnim = 1;
    const money = count * COIN_VALUE + close * CLOSE_PASS;
    if (money === 0) return;
    this.session.cash += money;
    if (count > 0) {
      const running = this.session.cashAnim > 0 ? this.session.cashPop : 0;
      this.session.cashPop = running + count * COIN_VALUE;
      this.session.cashAnim = 1;
    }
    this.garage.earn(money);
    this.bus.emit('coinTaken', undefined);
  }

  private endRace(won: boolean): void {
    this.state = this.states.menu;
    this.session.celebrating = won;

    const km = won ? this.finish / CONFIG.METERS_PER_UNIT / 1000 : this.player.distanceKm;
    const { elapsed } = this.session;
    const level = this.storage.getLevel();
    const prize = won && !this.toddler ? PRIZES[level] : 0;
    const { cash, crashes, nosUses } = this.session;
    const daily = this.daily.finish({ won, km, cash, crashes, nosUses, toddler: this.toddler });
    this.garage.earn(prize + daily);
    // Paid out: Toddler Mode may carry on from here.
    this.session.cash = 0;
    const records = recordRace(this.storage, {
      won,
      km,
      elapsed,
      level,
      counts: !this.toddler,
    });

    const offerToddler = this.toddlerMode && !won && this.traffic.level === LEVELS.easy;
    this.bus.emit('raceEnded', {
      won,
      km,
      elapsed,
      ...records,
      cash,
      prize,
      total: this.garage.money,
      daily,
      toddler: this.toddler,
      offerToddler,
    });
    if (offerToddler) this.countdown.start(CONFIG.TODDLER_AUTO_START);
  }

  private enterRace(): void {
    this.state = this.states.race;
    this.bus.emit('raceStarted', { touch: this.touch, toddler: this.toddler });
  }

  private reset(mode: GameMode = this.modes.classic): void {
    this.countdown.cancel();
    this.mode = mode;
    this.session = new RaceSession();
    this.player.reset();
    this.coins.reset();
    this.modes.toddlerMode.startFrom(0);
    this.traffic.level = LEVELS[mode.endless ? 'easy' : this.storage.getLevel()];
    this.traffic.reset();
    this.renderer.resetCelebration();
  }
}
