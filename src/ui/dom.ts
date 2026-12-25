/** Looks up an element the page is known to contain; fails loudly if it does not. */
export function find<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

export const findAll = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T[] => [...root.querySelectorAll<T>(selector)];

/** Runs the handler, then drops focus so the keyboard drives the car again. */
export function onClick(button: HTMLElement, handler: () => void): void {
  button.addEventListener('click', () => {
    handler();
    button.blur();
  });
}
