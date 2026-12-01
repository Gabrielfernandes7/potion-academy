import { describe, expect, it } from 'vitest';
import { currentStage, isStageUnlocked } from '../../src/game/stages/mapRules';

const done = (...stages: number[]) => (s: number): boolean => stages.includes(s);

describe('mapa', () => {
  it('a new match only unlocks stage 1', () => {
    const c = done();
    expect([1, 2, 3, 4].map(s => isStageUnlocked(s, c, 4))).toEqual([true, false, false, false]);
    expect(currentStage(c, 4)).toBe(1);
  });

  it('winning a stage unlocks the next one', () => {
    const c = done(1, 2);
    expect([1, 2, 3, 4].map(s => isStageUnlocked(s, c, 4))).toEqual([true, true, true, false]);
    expect(currentStage(c, 4)).toBe(3);
  });

  it('whoever already won a later stage (old progress) does not lose the earlier ones', () => {
    const c = done(4);
    expect([1, 2, 3, 4].map(s => isStageUnlocked(s, c, 4))).toEqual([true, true, true, true]);
  });

  it('with everything won, the current stage is the last one', () => {
    expect(currentStage(done(1, 2, 3, 4), 4)).toBe(4);
  });
});
