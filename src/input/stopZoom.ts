/** Two touches closer together than this count as a double tap. */
const DOUBLE_TAP_MS = 500;
/** A finger that travels further than this is swiping, not tapping. */
const TAP_MOVE_MAX = 12;

/** iOS Safari ignores user-scalable=no, so cancel its pinch and double-tap zoom here. */
export function stopZoom(): void {
  document.addEventListener('gesturestart', (event) => event.preventDefault());

  let lastEnd = Number.NEGATIVE_INFINITY;
  let start = { x: 0, y: 0 };
  document.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.changedTouches[0];
      if (touch) start = { x: touch.clientX, y: touch.clientY };
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    (event) => {
      const isSecond = event.timeStamp - lastEnd < DOUBLE_TAP_MS;
      lastEnd = event.timeStamp;
      const touch = event.changedTouches[0];
      if (!isSecond || !touch || !event.cancelable) return;
      event.preventDefault();
      // That also cancels the click, so give the button its second tap back.
      const moved = Math.hypot(touch.clientX - start.x, touch.clientY - start.y);
      if (moved > TAP_MOVE_MAX || !(event.target instanceof Element)) return;
      event.target.closest<HTMLElement>('button, label, a')?.click();
    },
    { passive: false },
  );
}
