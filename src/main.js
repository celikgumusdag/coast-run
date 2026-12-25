import { Game } from './core/Game.js';

// iOS Safari ignores user-scalable=no, so cancel its pinch gesture too
if (navigator.maxTouchPoints > 0) {
  document.addEventListener('gesturestart', (event) => event.preventDefault());
}

const canvas = document.getElementById('c');
const pad = document.getElementById('pad');

const game = new Game(canvas, pad);
game.run();
