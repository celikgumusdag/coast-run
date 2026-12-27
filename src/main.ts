/** Composition root: builds every part and hands each one what it needs. */
import { bindButtons } from './app/bindButtons';
import { EventBus } from './app/EventBus';
import type { GameEvents } from './app/events';
import { connectFeedback } from './app/feedback';
import { Game } from './app/Game';
import { GameLoop } from './app/GameLoop';
import { SoundController } from './audio/SoundController';
import { PREFERS_CALM_MOTION, TOUCH_SCREEN } from './config/device';
import { PlayerCar } from './entities/PlayerCar';
import { Track } from './entities/Track';
import { TrafficManager } from './entities/traffic/TrafficManager';
import { InputController } from './input/InputController';
import { findCar } from './rendering/cars';
import { Renderer } from './rendering/Renderer';
import { StorageService } from './services/Storage';
import { CarPicker } from './ui/CarPicker';
import { find } from './ui/dom';
import { Hud } from './ui/Hud';
import { KeyGuide } from './ui/KeyGuide';
import { LevelPicker } from './ui/LevelPicker';
import { MenuScreen } from './ui/MenuScreen';
import { Records } from './ui/Records';

// iOS Safari ignores user-scalable=no, so cancel its pinch gesture too.
if (navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault());
}

const bus = new EventBus<GameEvents>();
const storage = new StorageService();
const sound = new SoundController();
const records = new Records(storage);
const menu = new MenuScreen(records, TOUCH_SCREEN);
const input = new InputController(find('#pad'), new KeyGuide());
const player = new PlayerCar(findCar(storage.getCar()));
connectFeedback(bus, menu, sound, TOUCH_SCREEN);

const game = new Game({
  bus,
  storage,
  sound,
  input,
  player,
  track: new Track(),
  traffic: new TrafficManager(),
  renderer: new Renderer(
    find<HTMLCanvasElement>('#c'),
    find<HTMLCanvasElement>('#overlay'),
    PREFERS_CALM_MOTION,
  ),
  hud: new Hud(),
  touchScreen: TOUCH_SCREEN,
});

input.bind(game);
bindButtons(game);
new CarPicker(find('#garage'), player.car, (car) => game.selectCar(car), PREFERS_CALM_MOTION);
new LevelPicker(storage.getLevel(), (level) => game.selectLevel(level));
records.refresh();

new GameLoop((dt) => game.frame(dt)).start();
