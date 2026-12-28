import type { Control } from './InputState';

export const KEY_MAP: Readonly<Record<string, Control>> = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'nos',
  KeyS: 'nos',
  ShiftLeft: 'nos',
  ShiftRight: 'nos',
});
