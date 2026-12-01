import { describe, expect, it } from 'vitest';

// Gameplay rolls (map, items, enemies, boss attacks) go through game/rng.ts, so the seed holds.
// Boss lines and Roo's nap are just decoration and may use Math.random.
const ALLOWED = [/rng\.ts$/, /lines\.ts$/, /SleepSystem\.ts$/];
const files = import.meta.glob('../../src/game/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('contract: gameplay rolls use the seeded source', () => {
  it('nothing in src/game uses Math.random outside the decoration list', () => {
    expect(Object.keys(files).length).toBeGreaterThan(20);
    const bad = Object.entries(files)
      .filter(([f, src]) => !ALLOWED.some(r => r.test(f)) && /Math\.random/.test(src))
      .map(([f]) => f);
    expect(bad).toEqual([]);
  });
});
