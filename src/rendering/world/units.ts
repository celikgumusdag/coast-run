import { CONFIG, PLAYER_Z } from '../../config/game';

/** Half the road's width in metres; the game's own units are far smaller. */
export const ROAD = 6.4;
export const METRE = CONFIG.ROAD / ROAD;
export const toMetres = (units: number): number => units / METRE;

/** The world moves past a camera that stays near z = 0 and looks towards negative z. */
export const PLAYER_AT = -toMetres(PLAYER_Z);
