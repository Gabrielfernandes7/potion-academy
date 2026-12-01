// Issue #5: the bot plays each common stage (gems and door) over many seeds. Guarantees the 3 gems and the door are
// reachable and that a careful, sequential player finishes within the stage time. Runs in milliseconds (pure).
import { describe, expect, it } from 'vitest';
import { STAGES } from '../src/game/stages';
import { playMany, playStage } from './helpers/playthroughBot';

// each stage is simulated once and its two tests read the same result
const cache = new Map<number, ReturnType<typeof playMany>>();
const run = (n: number, def: (typeof STAGES)[number]) => { if (!cache.has(n)) cache.set(n, playMany(def, SEEDS)); return cache.get(n) as ReturnType<typeof playMany>; };

const SEEDS = Array.from({ length: 30 }, (_, i) => 1000 + i * 7919);
const COMMON = STAGES.map((def, i) => ({ def, n: i + 1 })).filter(({ def }) => def.door && !def.boss);

describe('the bot plays the common stages', () => {
  it('there are 15 common stages (20 stages minus 5 bosses)', () => {
    expect(COMMON).toHaveLength(STAGES.length - 5);
  });

  for (const { def, n } of COMMON) {
    it(`stage ${n} (${def.name}): gems and door reachable on every seed`, () => {
      const r = run(n, def);
      const failed = r.results.map((x, i) => ({ x, seed: SEEDS[i] })).filter(({ x }) => !x.won);
      expect(failed.map(f => `semente ${f.seed}: ${f.x.reason}`)).toEqual([]);
    });

    it(`stage ${n} (${def.name}): the careful bot, with two flasks, finishes within the time`, () => {
      const r = run(n, def);
      console.log(`fase ${String(n).padStart(2)} ${def.name.padEnd(24)} 1 frasco: mediana ${(r.medianMs / 1000).toFixed(0)} s, pior ${(r.worstMs / 1000).toFixed(0)} s | 2 frascos: pior ${(r.worstTwoMs / 1000).toFixed(0)} s | tempo da fase ${(def.time / 1000).toFixed(0)} s`);
      expect(r.worstTwoMs).toBeLessThanOrEqual(def.time);
    });
  }

  it('the bot is deterministic: the same seed gives the same result', () => {
    const def = COMMON[0].def;
    expect(playStage(def, 42)).toEqual(playStage(def, 42));
  });
});
