import type { SoundController } from '../audio/SoundController';
import { CONFIG, PLAYER_Z } from '../config/game';
import { LEVELS, type LevelName } from '../config/levels';
import {
  CLOSE_PASS,
  COIN_VALUE,
  DRIFT_PRIZE,
  DRIFT_SECONDS,
  dollars,
  PRIZES,
  SECOND_LEFT,
} from '../config/money';
import { Coins } from '../entities/Coins';
import { NosCans } from '../entities/NosCans';
import type { PlayerCar } from '../entities/PlayerCar';
import type { Track } from '../entities/Track';
import type { TrafficManager } from '../entities/traffic/TrafficManager';
import type { GameCommands } from '../input/GameCommands';
import type { InputController } from '../input/InputController';
import { ClassicMode } from '../modes/ClassicMode';
import type { GameMode } from '../modes/GameMode';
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
import type { GameBus } from './events';
import { Lessons } from './Lessons';
import { RaceSession } from './RaceSession';

/** Everything the game is built from; supplied by `main.ts`. */
export interface GameDependencies {
  bus: GameBus;
  storage: StorageService;
  garage: Garage;
  daily: DailyChallenge;
  player: PlayerCar<Car>;
  track: Track;
  traffic: TrafficManager;
  input: InputController;
  renderer: Renderer;
  hud: Hud;
  sound: SoundController;
}

/** Coordinates the current screen (state) and rule set (mode). */
export class Game implements Scene, GameCommands {
  readonly player: PlayerCar<Car>;
  readonly track: Track;
  readonly traffic: TrafficManager;
  readonly coins = new Coins();
  readonly cans = new NosCans();
  readonly input: InputController;
  readonly sound: SoundController;

  private readonly bus: GameBus;
  private readonly storage: StorageService;
  private readonly garage: Garage;
  private readonly daily: DailyChallenge;
  private readonly renderer: Renderer;
  private readonly hud: Hud;
  private readonly lessons: Lessons;

  private readonly mode: GameMode = new ClassicMode();
  private readonly states = {
    menu: new MenuState(this),
    race: new RaceState(this),
    paused: new PausedState(this),
  };

  private state: GameState = this.states.menu;
  private session = new RaceSession();

  constructor(deps: GameDependencies) {
    this.bus = deps.bus;
    this.storage = deps.storage;
    this.garage = deps.garage;
    this.daily = deps.daily;
    this.player = deps.player;
    this.track = deps.track;
    this.traffic = deps.traffic;
    this.input = deps.input;
    this.renderer = deps.renderer;
    this.hud = deps.hud;
    this.lessons = new Lessons(deps.storage);
    this.sound = deps.sound;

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
  get feat() {
    return this.session.feat;
  }
  get featAnim() {
    return this.session.featAnim;
  }
  get combo() {
    return this.session.combo;
  }
  get checkpointBonus() {
    return this.session.checkpointBonus;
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

  start(): void {
    this.reset();
    this.state = this.states.race;
    this.bus.emit('raceStarted', { touch: this.touch });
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
    this.bus.emit('paused', { unsaved: this.session.cash - this.session.banked });
  }

  resume(): void {
    if (!this.paused) return;
    this.state = this.states.race;
    this.bus.emit('resumed', { touch: this.touch });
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
    this.renderer.draw(this);
    if (this.session.celebrating) this.renderer.celebrate(dt);
    this.hud.update({
      phase: this.state.phase,
      time: this.session.time,
      maxTime: this.session.maxTime,
      bonus: this.session.bonusAnim > 0,
      distanceKm: this.player.distanceKm,
      speedKmh: this.player.speedKmh,
      cash: this.session.cash,
      nos: this.player.nos,
      burning: this.player.burning,
    });
  }

  drive(dt: number): void {
    const from = this.player.pos + PLAYER_Z;
    const { checkpointsPassed } = this.session;
    const { burning } = this.player;
    const outcome = this.mode.step(dt, this.session, {
      player: this.player,
      track: this.track,
      traffic: this.traffic,
      input: this.input,
      onCrash: () => {
        this.session.crashes++;
        this.session.combo.stop();
        this.bus.emit('crashed', undefined);
      },
    });
    if (this.player.burning && !burning) this.session.nosUses++;
    this.session.combo.tick(dt, this.player.drifting);
    this.collectCoins(from);
    this.collectCans(from);
    this.collectFeats();
    if (this.session.checkpointsPassed > checkpointsPassed) this.bank();
    this.hud.showHint(
      this.lessons.step(dt, {
        speedKmh: this.player.speedKmh,
        burning: this.player.burning,
        drifting: this.player.drifting,
        input: this.input,
      }),
    );
    if (outcome) this.endRace(outcome === 'won');
  }

  private collectCoins(from: number): void {
    const count = this.coins.collect(from, this.player.pos + PLAYER_Z, this.player.x);
    if (count === 0) return;
    const money = count * COIN_VALUE;
    const running = this.session.cashAnim > 0 ? this.session.cashPop : 0;
    this.session.cash += money;
    this.session.cashPop = running + money;
    this.session.cashAnim = 1;
    this.bus.emit('coinTaken', undefined);
  }

  /** A can fills the bottle to the top. */
  private collectCans(from: number): void {
    if (!this.cans.collect(from, this.player.pos + PLAYER_Z, this.player.x)) return;
    this.player.nos = 1;
    this.session.feat = 'NOS full!';
    this.session.featAnim = 1;
    this.bus.emit('nosTaken', undefined);
  }

  private collectFeats(): void {
    if (this.player.takeDrift() >= DRIFT_SECONDS) this.reward('Drift!', DRIFT_PRIZE);
    for (let i = 0; i < this.traffic.closePasses; i++) {
      // Both at the same time is the hardest of all.
      if (this.player.drifting) this.reward('Close drift!', CLOSE_PASS * 2);
      else this.reward('Close!', CLOSE_PASS);
    }
  }

  private reward(name: string, base: number): void {
    const { combo } = this.session;
    const { pay, bonus } = combo.add(base);
    this.session.cash += pay + bonus;
    this.session.feat =
      bonus > 0 ? `Combo x${combo.count}! +${dollars(pay + bonus)}` : `${name} +${dollars(pay)}`;
    this.session.featAnim = bonus > 0 ? 1.6 : 1;
    this.bus.emit('feat', { combo: combo.count });
  }

  /**
   * Only at a checkpoint and at the end of a race: money paid at once could be had without
   * racing, by taking the first coins and starting over.
   */
  private bank(): void {
    this.garage.earn(this.session.cash - this.session.banked);
    this.session.banked = this.session.cash;
  }

  private endRace(won: boolean): void {
    this.state = this.states.menu;
    this.session.celebrating = won;

    const km = won ? this.finish / CONFIG.METERS_PER_UNIT / 1000 : this.player.distanceKm;
    const { elapsed, time: left } = this.session;
    const level = this.storage.getLevel();
    const prize = won ? PRIZES[level] : 0;
    const timePrize = won ? Math.floor(left) * SECOND_LEFT : 0;
    const { cash, crashes, nosUses, combo } = this.session;
    const daily = this.daily.finish({ won, km, cash, crashes, nosUses, combo: combo.best });
    this.bank();
    this.garage.earn(prize + timePrize + daily);
    const records = recordRace(this.storage, {
      won,
      km,
      left,
      level,
    });

    this.bus.emit('raceEnded', {
      won,
      km,
      elapsed,
      left,
      ...records,
      cash,
      prize,
      timePrize,
      total: this.garage.money,
      daily,
    });
  }

  private reset(): void {
    this.session = new RaceSession(LEVELS[this.storage.getLevel()].bonus);
    this.player.reset();
    this.coins.reset();
    this.cans.reset();
    this.traffic.level = LEVELS[this.storage.getLevel()];
    this.traffic.reset();
    this.renderer.resetCelebration();
  }
}
