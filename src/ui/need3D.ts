import { find, findAll } from './dom';

/** Runs `start`; if the browser cannot draw in 3D, says so instead of leaving a dead menu. */
export function need3D<T>(start: () => T): T {
  try {
    return start();
  } catch (error) {
    find('#loading').remove();
    find('#menu').classList.add('over');
    find('#menu h1').textContent = 'No 3D Here';
    find('#msg').textContent =
      'Coast Run needs WebGL 2, and this browser has it switched off. Update the browser, or try another one.';
    for (const button of findAll('#menu button')) button.hidden = true;
    throw error;
  }
}
