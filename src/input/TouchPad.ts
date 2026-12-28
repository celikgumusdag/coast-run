import { findAll } from '../ui/dom';
import type { Control } from './InputState';

/** The on-screen steering and nitrous buttons. */
export function bindTouchPad(pad: HTMLElement, keys: Partial<Record<Control, boolean>>): void {
  for (const button of findAll('button[data-k]', pad)) {
    const control = button.dataset.k as Control;
    const set = (pressed: boolean) => () => {
      keys[control] = pressed;
    };
    button.addEventListener('pointerdown', set(true));
    for (const event of ['pointerup', 'pointercancel', 'pointerleave']) {
      button.addEventListener(event, set(false));
    }
  }
}
