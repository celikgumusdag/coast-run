/** Same query the stylesheet uses to hide the keyboard help. */
export const TOUCH_SCREEN = matchMedia('(hover: none) and (pointer: coarse)').matches;

const TABLET = matchMedia(
  '(hover: none) and (pointer: coarse) and (min-width: 600px) and (min-height: 600px)',
);

/** Same query as `styles/tablet.css`. Asked anew each time: a split view on an iPad is phone-sized. */
export const isTablet = (): boolean => TABLET.matches;

export const PREFERS_CALM_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
