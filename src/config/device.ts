/** Same query the stylesheet uses to hide the keyboard help. */
export const TOUCH_SCREEN = matchMedia('(hover: none) and (pointer: coarse)').matches;

export const PREFERS_CALM_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
