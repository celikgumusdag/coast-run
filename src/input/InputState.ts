export type Control = 'left' | 'right' | 'up' | 'down';

/** What the player is holding down right now, from any input device. */
export interface InputState {
  readonly keys: Partial<Record<Control, boolean>>;
  /** True once a finger has been used; the car then accelerates by itself. */
  readonly touch: boolean;
}
