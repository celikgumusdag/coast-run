import { isLevelName, type LevelName } from '../config/levels';
import { findAll } from './dom';

/** The Easy / Medium / Hard radio buttons. */
export class LevelPicker {
  constructor(selected: LevelName, onChange: (level: LevelName) => void) {
    for (const radio of findAll<HTMLInputElement>('[name=level]')) {
      radio.checked = radio.value === selected;
      radio.addEventListener('change', () => {
        if (isLevelName(radio.value)) onChange(radio.value);
      });
    }
  }
}
