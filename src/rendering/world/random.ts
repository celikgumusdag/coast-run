/** Repeatable random numbers, so the coast looks the same on every visit. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const wrap = (n: number, size: number) => ((n % size) + size) % size;

function lattice(x: number, y: number): number {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Smooth noise that repeats every `period` steps of y. */
export function noise(x: number, y: number, period: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [f, g] = [x - i, y - j];
  const [u, v] = [f * f * (3 - 2 * f), g * g * (3 - 2 * g)];
  const at = (a: number, b: number) => lattice(a, wrap(b, period));
  const near = at(i, j) * (1 - u) + at(i + 1, j) * u;
  const far = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
  return near * (1 - v) + far * v;
}
