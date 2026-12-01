import { describe, expect, it } from 'vitest';
import { deathTip } from '../src/game/deathTip';

describe('defeat tip', () => {
  it('each cause has a text and a tip', () => {
    for (const c of ['fire', 'water', 'earth', 'air', 'contact', 'overtime', null] as const) {
      const d = deathTip(c);
      expect(d.by.length).toBeGreaterThan(3);
      expect(d.tip.length).toBeGreaterThan(10);
    }
  });
  it('fire reminds that it is Roo\'s weakness', () => {
    expect(deathTip('fire').tip).toMatch(/fraqueza/);
  });
});
