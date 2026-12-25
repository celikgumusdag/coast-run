/** One-shot impact: a burst of muffled noise over a falling low thud. */
export function playCrash(ctx: AudioContext, noise: AudioBuffer): void {
  const now = ctx.currentTime;

  const burst = ctx.createBufferSource();
  burst.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(3500, now);
  filter.frequency.exponentialRampToValueAtTime(250, now + 0.45);
  hit(ctx, burst, filter, 0.5, 0.5);

  const thud = ctx.createOscillator();
  thud.type = 'triangle';
  thud.frequency.setValueAtTime(130, now);
  thud.frequency.exponentialRampToValueAtTime(35, now + 0.25);
  hit(ctx, thud, null, 0.4, 0.3);
}

function hit(
  ctx: AudioContext,
  source: AudioScheduledSourceNode,
  filter: AudioNode | null,
  volume: number,
  duration: number,
): void {
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  (filter ? source.connect(filter) : source).connect(gain).connect(ctx.destination);
  source.start(now);
  source.stop(now + duration);
}
