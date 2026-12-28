/** Two short bell notes; `step` raises them, so that a row of coins climbs. */
export function playCoin(ctx: AudioContext, step = 0): void {
  const now = ctx.currentTime;
  const pitch = 2 ** (step / 12);
  for (const [frequency, start] of [
    [988, 0],
    [1319, 0.05],
  ] as const) {
    const tone = ctx.createOscillator();
    const volume = ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.value = frequency * pitch;
    volume.gain.setValueAtTime(0, now + start);
    volume.gain.linearRampToValueAtTime(0.16, now + start + 0.005);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + start + 0.28);
    tone.connect(volume).connect(ctx.destination);
    tone.start(now + start);
    tone.stop(now + start + 0.3);
  }
}
