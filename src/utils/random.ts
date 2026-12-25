/** A source of numbers in [0, 1); injected so that tests can script it. */
export type Random = () => number;

export const defaultRandom: Random = () => Math.random();

export function pick<T>(items: readonly T[], random: Random): T {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
}
