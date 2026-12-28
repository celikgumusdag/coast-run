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
  bus.on('raceStarted', ({ touch }) => {
    sound.stopApplause();
    sound.unlock();
    menu.showRace(touch);
    cars.showDriven();
  });
  bus.on('paused', () => {
    sound.silence();
    if (touchScreen) menu.showPause();
  });
  bus.on('resumed', ({ touch }) => {
    sound.unlock();
    if (touchScreen) menu.showRace(touch);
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
    cars.refresh();
  });
}
