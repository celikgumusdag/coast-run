import { find, onClick } from '../ui/dom';
import type { Game } from './Game';

/** The menu and in-race buttons, plus window events the game cares about. */
export function bindButtons(game: Game): void {
  onClick(find('#go'), () => game.start());
  onClick(find('#again'), () => (game.touchScreen ? game.pause() : game.home()));
  onClick(find('#resume'), () => game.resume());
  onClick(find('#toMenu'), () => game.home());
  onClick(find('#toddler'), () => game.startToddler());

  // Any tap or key press means someone is choosing: stop the countdown.
  addEventListener('pointerdown', () => game.cancelCountdown(), true);
  addEventListener(
    'keydown',
    (e) => {
      if (!e.repeat) game.cancelCountdown();
    },
    true,
  );

  addEventListener('resize', () => game.resize());
}
