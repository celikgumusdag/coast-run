import { find, onClick } from '../ui/dom';
import type { Game } from './Game';

/** The menu and in-race buttons, plus window events the game cares about. */
export function bindButtons(game: Game): void {
  onClick(find('#go'), () => game.start());
  onClick(find('#again'), () => (game.touchScreen ? game.pause() : game.home()));
  onClick(find('#resume'), () => game.resume());
  onClick(find('#toMenu'), () => game.home());

  addEventListener('resize', () => game.resize());
}
