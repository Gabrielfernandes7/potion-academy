import { describe, expect, it } from 'vitest';
import { BOSS_LINES, pickBossLine } from '../../../src/game/entities/bosses/belladonna/lines';

describe('Belladonna lines', () => {
  it('every kind of line has at least one short sentence', () => {
    for (const [kind, list] of Object.entries(BOSS_LINES)) {
      expect(list.length, kind).toBeGreaterThan(0);
      for (const line of list) expect(line.length, line).toBeLessThanOrEqual(28);
    }
  });
  it('the roll covers the whole list and never overflows the index', () => {
    expect(pickBossLine('hurt', 0)).toBe(BOSS_LINES.hurt[0]);
    expect(pickBossLine('hurt', 0.999)).toBe(BOSS_LINES.hurt[BOSS_LINES.hurt.length - 1]);
  });
});
