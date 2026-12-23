import { Game } from './core/Game.js';

const canvas = document.getElementById('c');
const pad = document.getElementById('pad');

const game = new Game(canvas, pad);
game.run();
