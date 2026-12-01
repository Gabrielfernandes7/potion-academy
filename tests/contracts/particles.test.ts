// Rule from docs/21-desempenho.md: no particle emitter per effect. Emitters are born in the pool
// (game/fx/particlePool.ts); outside it, only the long-lived fixed scenes below may create one (once, on opening).
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>('/src/**/*.ts', { query: '?raw', import: 'default', eager: true });

const ALLOWED = [
  '/src/game/fx/particlePool.ts', // the pool itself
  '/src/scenes/EndScene.ts',      // the end scene: two emitters created once, living until the scene closes
];

describe('performance: particles', () => {
  it('only the pool (and the end scene) creates emitters with add.particles', () => {
    const offenders = Object.entries(sources)
      .filter(([file, src]) => /\badd\.particles\(/.test(src) && !ALLOWED.includes(file))
      .map(([file]) => file);
    expect(offenders, 'use fxPool(scene).burst(...) em vez de add.particles').toEqual([]);
  });

  it('the exception list did not go stale', () => {
    for (const file of ALLOWED) expect(Object.keys(sources), file).toContain(file);
  });
});
