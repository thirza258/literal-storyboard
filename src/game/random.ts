/** Deterministic pseudo-randomness. Every simulation path uses this, never Math.random. */

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seedFromString(value: string): number {
  return hashString(value.trim() || "literal-storyboard");
}

export interface Rng {
  readonly seed: number;
  next(): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  picks<T>(items: readonly T[], count: number): T[];
  chance(probability: number): boolean;
  shuffle<T>(items: readonly T[]): T[];
  weighted<T>(items: readonly { value: T; weight: number }[]): T;
}

/** mulberry32 — small, fast, and stable across browsers. */
export function createRng(seed: number | string): Rng {
  let state = (typeof seed === "string" ? seedFromString(seed) : seed) >>> 0;
  if (state === 0) state = 0x9e3779b9;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number) =>
    Math.floor(next() * (max - min + 1)) + min;

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  return {
    seed: typeof seed === "number" ? seed : seedFromString(seed),
    next,
    int,
    pick: <T>(items: readonly T[]) => items[int(0, items.length - 1)],
    picks: <T>(items: readonly T[], count: number) => shuffle(items).slice(0, count),
    chance: (probability: number) => next() < probability,
    shuffle,
    weighted: <T>(items: readonly { value: T; weight: number }[]) => {
      const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
      if (total <= 0) return items[0].value;
      let roll = next() * total;
      for (const item of items) {
        roll -= Math.max(0, item.weight);
        if (roll <= 0) return item.value;
      }
      return items[items.length - 1].value;
    },
  };
}

/**
 * A d20 for an engine check. The campaign keeps a monotonically increasing
 * counter, so replaying a save cannot be used to reroll the same check.
 */
export function rollD20(seed: number, counter: number, salt: string): number {
  const rng = createRng(hashString(`${seed}:${counter}:${salt}`));
  return rng.int(1, 20);
}

/** Deterministic 0–1 value from a seed and a label. */
export function unitFromSeed(seed: number, label: string): number {
  return createRng(hashString(`${seed}:${label}`)).next();
}