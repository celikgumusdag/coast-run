/** Glides an AudioParam to a value, which avoids clicks. */
export function glide(ctx: BaseAudioContext, param: AudioParam, value: number): void {
  param.setTargetAtTime(value, ctx.currentTime, 0.04);
}
