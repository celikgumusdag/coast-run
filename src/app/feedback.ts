import type { SoundController } from '../audio/SoundController';
import type { CarPicker } from '../ui/CarPicker';
import type { MenuScreen } from '../ui/MenuScreen';
import type { GameBus } from './events';

/** Connects game events to what the player sees and hears. */
export function connectFeedback(
  bus: GameBus,
  menu: MenuScreen,
  sound: SoundController,
  cars: CarPicker,
  touchScreen: boolean,
): void {
  bus.on('raceStarted', ({ touch, toddler }) => {
    sound.stopApplause();
    sound.unlock();
    menu.showRace(touch, toddler);
    cars.showDriven();
  });
  bus.on('paused', () => {
    sound.silence();
    if (touchScreen) menu.showPause();
  });
  bus.on('resumed', ({ touch, toddler }) => {
    sound.unlock();
    if (touchScreen) menu.showRace(touch, toddler);
  });
  bus.on('returnedHome', () => {
    sound.stopApplause();
    menu.showHome();
    cars.refresh();
  });
  bus.on('coinTaken', () => sound.coin());
  bus.on('crashed', () => sound.crash());
  bus.on('padInvisible', (invisible) => menu.setPadInvisible(invisible));
  bus.on('raceEnded', (result) => {
    if (result.won) sound.applause();
    else sound.disappointed();
    menu.showResult(result);
    // A small child gets cars to drive, not cars to save up for.
    cars.refresh(result.won && result.toddler);
  });
  bus.on('countdown', (seconds) => menu.showCountdown(seconds));
}
