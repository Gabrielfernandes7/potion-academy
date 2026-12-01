import { describe, expect, it } from 'vitest';
import { BOMB_ORDER, BOMB_TYPES, CONFIG } from '../src/config';
import { crossTiles, dominates } from '../src/game/balance';

describe('potion balance', () => {
  it('no potion is better than another in everything (all of them have a reason to exist)', () => {
    for (const a of BOMB_ORDER) {
      for (const b of BOMB_ORDER) {
        if (a === b) continue;
        expect(dominates(BOMB_TYPES[b], BOMB_TYPES[a]), `${b} domina ${a}`).toBe(false);
      }
    }
  });

  it('the range of the paid potions does not exceed 3 (15 x 13 map)', () => {
    for (const id of BOMB_ORDER) expect(BOMB_TYPES[id].radius).toBeLessThanOrEqual(3);
  });

  it('the starting potion is fire; the others are learned on the journey (learning.ts)', () => {
    expect(BOMB_ORDER[0]).toBe('normal');
  });

  it('crossTiles counts the tiles of a cross', () => {
    expect(crossTiles(2)).toBe(9);
    expect(crossTiles(3)).toBe(13);
  });
});

describe('power-up limits', () => {
  it('the sum of the limits does not make the character too strong', () => {
    expect(CONFIG.maxBombs + CONFIG.maxBombUp).toBeLessThanOrEqual(5);
    expect(CONFIG.maxFireUp).toBeLessThanOrEqual(3);
    expect(CONFIG.maxSpeedUp).toBeLessThanOrEqual(2);
  });
});

describe('chefe', () => {
  it('the floor warning leaves time to react (at least 1 s)', () => {
    expect(CONFIG.bossTelegraphMs).toBeGreaterThanOrEqual(1000);
  });
  it('the furious phase interval is shorter, but still fair', () => {
    expect(CONFIG.bossFuriousCooldownMs).toBeLessThan(CONFIG.bossCooldownMs);
    expect(CONFIG.bossFuriousCooldownMs).toBeGreaterThan(CONFIG.bossTelegraphMs);
  });
});
