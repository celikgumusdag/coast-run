import { find } from './dom';

/** Fills the bar and uncovers the menu once a first frame, with the car in the garage, is drawn. */
export function finishLoading(): void {
  // The second frame starts after the first one is on the screen.
  requestAnimationFrame(() => requestAnimationFrame(() => void uncover()));
}

async function uncover(): Promise<void> {
  const loading = find('#loading');
  const bar = find('#loading i');
  const { transform } = getComputedStyle(bar, '::before');
  await bar.animate([{ transform }, { transform: 'none' }], {
    pseudoElement: '::before',
    duration: 220,
    easing: 'ease-out',
    fill: 'forwards',
  }).finished;
  loading.classList.add('done');
  await loading.animate([{ opacity: 1 }, { opacity: 0 }], 300).finished;
  loading.remove();
}
