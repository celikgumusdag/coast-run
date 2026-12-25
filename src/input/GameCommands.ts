/** What the input devices are allowed to ask of the game. */
export interface GameCommands {
  isPlaying(): boolean;
  /** On the menu or a result screen. */
  isIdle(): boolean;
  start(): void;
  home(): void;
  togglePause(): void;
  toggleMute(): void;
  blur(): void;
  pointerDown(): void;
}
