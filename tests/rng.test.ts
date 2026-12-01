import { afterEach, describe, expect, it } from 'vitest';
import { clearSeed, currentSeed, mulberry32, random, seedFromUrl, startRun } from '../src/game/rng';
import { buildTiles } from '../src/game/grid';

afterEach(() => clearSeed());

describe('seeded roll source', () => {
  it('the same seed repeats the sequence; different seeds diverge', () => {
    startRun(42); const a = [random(), random(), random()];
    startRun(42); const b = [random(), random(), random()];
    startRun(43); const c = [random(), random(), random()];
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(currentSeed()).toBe(43);
  });
  it('without a requested seed, rolls one and returns it (to repeat later)', () => {
    const s = startRun();
    expect(Number.isInteger(s)).toBe(true);
    const x = random(); startRun(s);
    expect(random()).toBe(x);
  });
  it('mulberry32 is the same generator as the music', async () => {
    const t = await import('../src/audio/tracks');
    expect(t.mulberry32).toBe(mulberry32);
  });
  it('reads ?seed= from the URL and ignores invalid values', () => {
    expect(seedFromUrl('?seed=849201')).toBe(849201);
    expect(seedFromUrl('?seed=abc')).toBeNull();
    expect(seedFromUrl('?x=1')).toBeNull();
    expect(seedFromUrl('')).toBeNull();
  });
  it('the stage map is the same with the same seed', () => {
    const gen = (seed: number) => { startRun(seed); return buildTiles(15, 13, 0.6, () => false).tiles; };
    expect(gen(7)).toEqual(gen(7));
    expect(gen(7)).not.toEqual(gen(8));
  });
});
