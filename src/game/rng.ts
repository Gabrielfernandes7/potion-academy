// The game's source of rolls (map, items, enemies and boss attacks). Without a seed, it is the usual Math.random;
// with a seed (`?seed=123` in the URL, or startRun(123)), the same seed generates the same map and the same rolls in the same
// order, which reproduces a bug or a balance situation. Purely visual effects and sounds do NOT use this source (they do not spend
// the sequence), so the seed keeps working when a glow changes.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let source: () => number = Math.random;
let current: number | null = null;

/** A number in [0, 1), from the match's source. */
export function random(): number {
  return source();
}

/** Starts a match with a seed (or without, and then rolls a new one so it can be repeated later). Returns the seed. */
export function startRun(seed?: number | null): number {
  const s = Number.isFinite(seed as number) ? (seed as number) >>> 0 : Math.floor(Math.random() * 0xffffffff);
  current = s;
  source = mulberry32(s);
  return s;
}

/** Goes back to Math.random (tests, support pages). */
export function clearSeed(): void {
  source = Math.random;
  current = null;
}

export function currentSeed(): number | null {
  return current;
}

/** The seed requested in the URL (`?seed=123`), or null. */
export function seedFromUrl(search: string): number | null {
  const v = new URLSearchParams(search).get('seed');
  if (v === null || !/^\d{1,10}$/.test(v)) return null;
  return Number(v) >>> 0;
}
