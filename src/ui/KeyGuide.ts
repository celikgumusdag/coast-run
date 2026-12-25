import type { InputState } from '../input/InputState';
import { findAll } from './dom';

/** Lights up the keys on the menu's keyboard diagram. */
export class KeyGuide {
  private readonly keys = findAll('.kb kbd[data-key]');

  /** @param extra command keys held right now, by their `data-key` */
  sync(held: InputState['keys'], extra: Readonly<Record<string, boolean>> = {}): void {
    const active: Readonly<Record<string, boolean | undefined>> = { ...held, ...extra };
    for (const element of this.keys) {
      element.classList.toggle('active', Boolean(active[element.dataset.key ?? '']));
    }
  }
}
