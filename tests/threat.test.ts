// Issue #17: the frog chase brings tension without doubling the pressure, and stage 1 (the tutorial) goes without it.
// Measured with the bot (tests/helpers/playthroughBot.ts) and the enemy simulation (tests/helpers/threatSim.ts), 30 seeds
// per stage. The bot does not flee: the numbers are the pressure of the plan, not what a careful player suffers.
import { describe, expect, it } from 'vitest';
import { STAGES } from '../src/game/stages';
import { stageThreat, type StageThreat } from './helpers/threatSim';

const SEEDS = Array.from({ length: 30 }, (_, i) => 1000 + i * 7919);
const COMMON = STAGES.map((def, i) => ({ def, n: i + 1 })).filter(({ def }) => def.door && !def.boss);

const cache = new Map<number, StageThreat>();
const threatOf = (n: number, def: (typeof STAGES)[number]): StageThreat => {
  if (!cache.has(n)) cache.set(n, stageThreat(def, SEEDS));
  return cache.get(n) as StageThreat;
};

describe('tension: frog chase (issue #17)', () => {
  it('stage 1 (O CHAMADO, the tutorial) has no chase: with or without it, the pressure is the same', () => {
    const first = COMMON[0];
    expect(first.def.name).toBe('O CHAMADO');
    const t = threatOf(first.n, first.def);
    expect(t.chasers).toBe(0);
    expect(t.hitsOn).toBe(t.hitsOff);
  });

  for (const { def, n } of COMMON.slice(1)) {
    it(`stage ${n} (${def.name}): the chase adds at most 3 touches on average (it does not double the pressure)`, () => {
      const t = threatOf(n, def);
      expect(t.hitsOn - t.hitsOff).toBeLessThanOrEqual(3);
    });
  }

  it('the chase really changes something in at least 3 stages (otherwise the rule has no effect)', () => {
    const changed = COMMON.filter(({ def, n }) => {
      const t = threatOf(n, def);
      return t.hitsOn > t.hitsOff;
    });
    expect(changed.length).toBeGreaterThanOrEqual(3);
  });

  it('the average damage with chase stays below Roo life (24) on every common stage', () => {
    for (const { def, n } of COMMON) {
      const t = threatOf(n, def);
      expect(t.damageOn, def.name).toBeLessThan(24);
    }
  });

  it('the bot still finishes within the stage time (the chase does not change the plan)', () => {
    for (const { def, n } of COMMON) {
      const t = threatOf(n, def);
      expect(t.timeWorstTwoMs, def.name).toBeLessThanOrEqual(def.time);
      expect(t.wins, def.name).toBe(SEEDS.length);
    }
  });
});
