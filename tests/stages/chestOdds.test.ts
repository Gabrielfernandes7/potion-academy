import { describe, expect, it } from 'vitest';
import { STAGES } from '../../src/game/stages/index';

describe('chest roll per stage', () => {
  it('each stage has chances that add up to 100%', () => {
    for (const [i, stage] of STAGES.entries()) {
      const total = stage.chest.reduce((sum, odd) => sum + odd.chance, 0);
      expect(Math.abs(total - 1), `fase ${i + 1}`).toBeLessThan(1e-9);
    }
  });
  it('the chances of each chest add up to 1 and none is zero', () => {
    for (const stage of STAGES) {
      for (const odd of stage.chest) expect(odd.chance).toBeGreaterThan(0);
      expect(stage.chest.reduce((n, o) => n + o.chance, 0)).toBeCloseTo(1, 6);
    }
  });
});
