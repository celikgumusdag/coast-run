import type { SoundController } from '../audio/SoundController';
import type { Portal } from '../services/portal';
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
  bus.on('paused', ({ unsaved }) => {
    sound.silence();
    if (touchScreen) menu.showPause(unsaved);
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
  bus.on('feat', ({ combo }) => sound.feat(combo));
  bus.on('crashed', () => sound.crash());
  bus.on('padInvisible', (invisible) => menu.setPadInvisible(invisible));
  bus.on('raceEnded', (result) => {
    if (result.won) sound.applause();
    else sound.disappointed();
    menu.showResult(result);
    cars.refresh();
  });
}

/** Tells the site around the game when someone is playing, and obeys its sound button. */
export function connectSite(bus: GameBus, portal: Portal, sound: SoundController): void {
  portal.onMute((muted) => sound.muteFromOutside(muted));
  bus.on('raceStarted', () => portal.tell('gameplayStart'));
  bus.on('resumed', () => portal.tell('gameplayStart'));
  bus.on('paused', () => portal.tell('gameplayStop'));
  bus.on('returnedHome', () => portal.tell('gameplayStop'));
  bus.on('raceEnded', ({ won }) => {
    portal.tell('gameplayStop');
    if (won) portal.tell('happytime');
  });
}
