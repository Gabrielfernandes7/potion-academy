import { describe, expect, it } from 'vitest';
import { BRAZIER } from '../src/config';
import { buildTiles, isSpawnSafe } from '../src/game/grid';
import {
  goalText, goalView, introTip, isComplete, objectiveOf, pickBrazierCells, waveKind, wavesDue, type Objective, type Progress,
} from '../src/game/objective';
import { mulberry32 } from '../src/game/rng';
import { walkBlast } from '../src/game/blast';
import { STAGES } from '../src/game/stages';
import { ENEMY_TYPES } from '../src/game/entities/enemies/defs';
import { CONFIG } from '../src/config';

const P: Progress = { gems: 0, gemsNeeded: 3, lit: 0, surviveMs: 0, huntAlive: 0, huntTotal: 0 };

describe('stage objectives', () => {
  it('without an objective, the stage is a gems one', () => {
    expect(objectiveOf({})).toEqual({ type: 'gems' });
  });

  it('gems: complete with the 3', () => {
    const o: Objective = { type: 'gems' };
    expect(isComplete(o, { ...P, gems: 2 })).toBe(false);
    expect(isComplete(o, { ...P, gems: 3 })).toBe(true);
  });

  it('braziers: complete with all lit', () => {
    const o: Objective = { type: 'braziers', count: 3 };
    expect(isComplete(o, { ...P, lit: 2 })).toBe(false);
    expect(isComplete(o, { ...P, lit: 3 })).toBe(true);
    expect(goalView(o, { ...P, lit: 5 })).toEqual({ kind: 'braziers', done: 3, total: 3 });
  });

  it('survive: complete with the time and the HUD counts in seconds', () => {
    const o: Objective = { type: 'survive', ms: 60000, waveMs: 12000, waves: ['clock'] };
    expect(isComplete(o, { ...P, surviveMs: 59999 })).toBe(false);
    expect(isComplete(o, { ...P, surviveMs: 60000 })).toBe(true);
    expect(goalView(o, { ...P, surviveMs: 12500 })).toEqual({ kind: 'survive', done: 12, total: 60 });
    expect(goalView(o, { ...P, surviveMs: 999999 }).done).toBe(60);
  });

  it('hunt: complete when none is left, and never before there is someone to hunt', () => {
    const o: Objective = { type: 'hunt', kind: 'ghost' };
    expect(isComplete(o, { ...P, huntTotal: 2, huntAlive: 1 })).toBe(false);
    expect(isComplete(o, { ...P, huntTotal: 2, huntAlive: 0 })).toBe(true);
    expect(isComplete(o, { ...P, huntTotal: 0, huntAlive: 0 })).toBe(false);
    expect(goalView(o, { ...P, huntTotal: 3, huntAlive: 1 })).toEqual({ kind: 'hunt', done: 2, total: 3 });
  });

  it('the waves arrive one per interval, alternating kinds, and stop at the end of the time', () => {
    const o: Objective = { type: 'survive', ms: 60000, waveMs: 15000, waves: ['frog', 'rat'] };
    expect(wavesDue(o, 14999, 0)).toBe(0);
    expect(wavesDue(o, 15000, 0)).toBe(1);
    expect(wavesDue(o, 31000, 1)).toBe(1);
    expect(wavesDue(o, 999999, 0)).toBe(4);
    expect([0, 1, 2].map(n => waveKind(o, n))).toEqual(['frog', 'rat', 'frog']);
    expect(wavesDue({ type: 'gems' }, 99999, 0)).toBe(0);
  });

  it('the card tip states the objective, except on gems stages', () => {
    expect(introTip({ tip: 'dica' })).toBe('dica');
    expect(introTip({ objective: { type: 'braziers', count: 3 } })).toContain('OBJETIVO: acenda os 3 braseiros');
    expect(introTip({ objective: { type: 'hunt', kind: 'lantern' }, tip: 'x' })).toMatch(/^OBJETIVO: .* x$/);
    expect(goalText({ type: 'hunt', kind: 'lantern' })).toContain('lanternas vivas');
    expect(goalText({ type: 'hunt', kind: 'ghost' })).toContain('fantasmas');
    expect(goalText({ type: 'survive', ms: 60000, waveMs: 1, waves: [] })).toContain('60 s');
  });
});

describe('braziers: where they go', () => {
  const door = { x: CONFIG.cols - 2, y: CONFIG.rows - 2 };
  const build = (seed: number) => buildTiles(CONFIG.cols, CONFIG.rows, 0.55, (x, y) => isSpawnSafe(x, y, CONFIG.cols, CONFIG.rows), mulberry32(seed)).tiles;

  it('over many seeds: the requested number, in corridors, far from the start, the door and each other', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const cells = pickBrazierCells(build(seed), 3, door, mulberry32(seed + 9));
      expect(cells, `semente ${seed}`).toHaveLength(3);
      for (const c of cells) {
        expect(c.x % 2 === 1 && c.y % 2 === 1, 'casa ímpar').toBe(true);
        expect(Math.abs(c.x - 1) + Math.abs(c.y - 1)).toBeGreaterThanOrEqual(5);
        expect(Math.abs(c.x - door.x) + Math.abs(c.y - door.y)).toBeGreaterThanOrEqual(3);
      }
      for (const a of cells) for (const b of cells) if (a !== b) expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBeGreaterThanOrEqual(2);
    }
  });

  it('the brazier absorbs the explosion: it reaches the brazier and stops there', () => {
    const tiles = build(3);
    tiles[5][5] = 0; tiles[5][6] = 0; tiles[5][7] = BRAZIER; tiles[5][8] = 0;
    const seen = [...walkBlast(5, 5, 3, false, (x, y) => tiles[y]?.[x] ?? null)].map(t => `${t.x},${t.y}`);
    expect(seen).toContain('7,5');
    expect(seen).not.toContain('8,5');
  });
});

describe('the stages use the objectives', () => {
  const common = STAGES.filter(s => s.door && !s.boss);

  it('there is a bit of each: 9 gems, 2 braziers, 2 survive, 2 hunt', () => {
    const count = (t: string) => common.filter(s => objectiveOf(s).type === t).length;
    expect([count('gems'), count('braziers'), count('survive'), count('hunt')]).toEqual([9, 2, 2, 2]);
  });

  it('each objective has what it needs to be completed', () => {
    for (const s of common) {
      const o = objectiveOf(s);
      if (o.type === 'hunt') {
        const rule = s.enemies.find(r => r.kind === o.kind);
        expect(rule, `${s.name}: quem caçar`).toBeTruthy();
        expect(rule?.start, `${s.name}: sem reforço, senão a caçada nunca acaba`).toBe(rule?.max);
        expect(rule?.every, s.name).toBeUndefined();
        expect(ENEMY_TYPES[o.kind].harmless, s.name).toBeFalsy();
      }
      if (o.type === 'survive') {
        expect(s.time, `${s.name}: sobra tempo para chegar à porta`).toBeGreaterThanOrEqual(o.ms + 20000);
        for (const k of o.waves) expect(s.enemies.some(r => r.kind === k), `${s.name}: regra de ${k}`).toBe(true);
      }
    }
  });
});
