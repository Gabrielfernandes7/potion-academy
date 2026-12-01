import { describe, expect, it } from 'vitest';
import { BASE_HIT, MULT, damageTo, hitsToKill, multiplierFor } from '../../src/game/entities/damage';
import { EntityId, PROFILES } from '../../src/game/entities/profiles';
import { isImmune } from '../../src/game/entities/enemies/defs';

const ELEMENTS = ['fire', 'water', 'earth', 'air'] as const;
const ids = Object.keys(PROFILES) as EntityId[];

describe('damage by element', () => {
  it('weakness deals more, resistance less, immunity zero', () => {
    const p = PROFILES.mandrake;
    expect(multiplierFor(p, 'fire')).toBe(MULT.weak);
    expect(multiplierFor(p, 'earth')).toBe(MULT.resist);
    expect(damageTo(p, 'fire')).toBeGreaterThan(BASE_HIT);
    expect(damageTo(p, 'water')).toBeLessThan(BASE_HIT);
    expect(damageTo(PROFILES.flower, 'water')).toBe(0);
  });

  it('zero damage only where there is immunity; the rest deals at least 1', () => {
    for (const id of ids) for (const el of ELEMENTS) {
      expect(damageTo(PROFILES[id], el) === 0).toBe(PROFILES[id].immune.includes(el));
    }
  });

  it('every character has an attribute, at least one weakness and no contradictory rule', () => {
    for (const id of ids) {
      const p = PROFILES[id];
      if (id === 'ouroboros') continue; // its weakness rotates with the cycle (bosses/ouroboros/rules.ts), so the table stays empty
      expect(p.weak.length, id).toBeGreaterThan(0);
      expect(p.maxHp, id).toBeGreaterThan(0);
      for (const el of p.weak) {
        expect(p.resist, id).not.toContain(el);
        expect(p.immune, id).not.toContain(el);
      }
      // the main attribute is never a weakness
      expect(p.weak, id).not.toContain(p.element);
    }
  });

  it('no potion is the best against everyone: each element is weak against some character', () => {
    for (const el of ELEMENTS) {
      const bestEverywhere = ids.every(id => PROFILES[id].weak.includes(el));
      expect(bestEverywhere, el).toBe(false);
    }
    // and the three elements Roo buys have someone they are weak against or at least neutral
    for (const el of ELEMENTS) expect(ids.some(id => damageTo(PROFILES[id], el) >= BASE_HIT)).toBe(true);
  });

  it('a weakness takes down the frog and the ghost in one hit; neutral takes two', () => {
    expect(hitsToKill(PROFILES.frog, 'earth')).toBe(1);
    expect(hitsToKill(PROFILES.ghost, 'water')).toBe(1);
    expect(hitsToKill(PROFILES.frog, 'fire')).toBe(2);
    expect(hitsToKill(PROFILES.ghost, 'fire')).toBe(2);
  });

  it('no character requires too many hits with any element that hurts it', () => {
    for (const id of ids) for (const el of ELEMENTS) {
      const n = hitsToKill(PROFILES[id], el);
      if (n !== Infinity) expect(n, `${id}/${el}`).toBeLessThanOrEqual(14);
    }
  });

  it('isImmune comes from the same table', () => {
    expect(isImmune('flower', 'water')).toBe(true);
    expect(isImmune('ghost', 'earth')).toBe(true);
    expect(isImmune('frog', 'water')).toBe(false);
  });
});
