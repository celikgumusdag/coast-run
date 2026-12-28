import { find } from './dom';

/** Uncovers the menu once a first frame, with the car in the garage, has been drawn. */
export function finishLoading(): void {
  const loading = find('#loading');
  // The second frame starts after the first one is on the screen.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      loading.classList.add('done');
      setTimeout(() => loading.remove(), 350);
    }),
  );
}
