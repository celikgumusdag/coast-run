/** Composition root: builds every part and hands each one what it needs. */
import { bindButtons } from './app/bindButtons';
import { EventBus } from './app/EventBus';
import type { GameEvents } from './app/events';
import { connectFeedback, connectSite } from './app/feedback';
import { Game } from './app/Game';
import { GameLoop } from './app/GameLoop';
import { SoundController } from './audio/SoundController';
import { PREFERS_CALM_MOTION, TOUCH_SCREEN } from './config/device';
import { PlayerCar } from './entities/PlayerCar';
import { Track } from './entities/Track';
import { TrafficManager } from './entities/traffic/TrafficManager';
import { InputController } from './input/InputController';
import { stopZoom } from './input/stopZoom';
import { Renderer } from './rendering/Renderer';
import { DailyChallenge } from './services/DailyChallenge';
import { Garage } from './services/Garage';
import { connectPortal, isPortal } from './services/portal';
import { StorageService } from './services/Storage';
import { CarPicker } from './ui/CarPicker';
import { find } from './ui/dom';
import { Hud } from './ui/Hud';
import { KeyGuide } from './ui/KeyGuide';
import { LevelPicker } from './ui/LevelPicker';
import { finishLoading } from './ui/loading';
import { MenuScreen } from './ui/MenuScreen';
import { need3D } from './ui/need3D';
import { Records } from './ui/Records';

if (navigator.maxTouchPoints > 0) stopZoom();

const canvas = find<HTMLCanvasElement>('#c');
const renderer = need3D(
  () => new Renderer(canvas, find<HTMLCanvasElement>('#overlay'), PREFERS_CALM_MOTION),
);
// A tablet can take the graphics memory back while the game is in the background.
canvas.addEventListener('webglcontextrestored', () => location.reload());

const bus = new EventBus<GameEvents>();
const portal = isPortal(location, document.referrer) ? await connectPortal() : null;
portal?.tell('loadingStart');
const storage = new StorageService(portal?.store);
const garage = new Garage(storage);
const daily = new DailyChallenge(storage);
const sound = new SoundController();
const records = new Records(storage);
const menu = new MenuScreen(records, garage, daily, TOUCH_SCREEN, (id) => cars.photo(id));
const input = new InputController(find('#pad'), new KeyGuide());
const player = new PlayerCar(garage.drivenCar());

const game = new Game({
  bus,
  storage,
  garage,
  daily,
  sound,
  input,
  player,
  track: new Track(),
  traffic: new TrafficManager(),
  renderer,
  hud: new Hud(),
  touchScreen: TOUCH_SCREEN,
});

input.bind(game);
bindButtons(game);
const cars = new CarPicker(
  find('#garage'),
  garage,
  player.car,
  (car) => game.selectCar(car),
  PREFERS_CALM_MOTION,
  () => menu.refreshTotals(),
);
connectFeedback(bus, menu, sound, cars, TOUCH_SCREEN);
if (portal) connectSite(bus, portal, sound);
new LevelPicker(storage.getLevel(), (level) => game.selectLevel(level));
menu.showHome();

new GameLoop((dt) => game.frame(dt)).start();
finishLoading();
portal?.tell('loadingStop');
