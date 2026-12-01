import { describe, expect, it } from 'vitest';
import { BASE_HIT, damageTo, hitsToKill } from '../../src/game/entities/damage';
import { PROFILES } from '../../src/game/entities/profiles';
import { HEART_HEAL, HP_GREEN, HP_RED, HP_YELLOW, ROO_MAX_HP, damageToRoo, healRoo, hpBarView, hpColor } from '../../src/game/entities/roo';
import { CONFIG } from '../../src/config';

describe('Roo life', () => {
  it('uses the table profile: fire is the weakness, water is the resistance', () => {
    expect(PROFILES.roo.weak).toEqual(['fire']);
    expect(PROFILES.roo.resist).toContain('water');
    expect(damageToRoo('fire')).toBeGreaterThan(damageToRoo('earth'));
    expect(damageToRoo('earth')).toBe(BASE_HIT);
    expect(damageToRoo('air')).toBe(BASE_HIT);
    expect(damageToRoo('water')).toBeLessThan(BASE_HIT);
    expect(damageToRoo('water')).toBeGreaterThanOrEqual(1);
  });
  it('fire is the element that hurts Roo most (and no other ties)', () => {
    const els = ['fire', 'water', 'earth', 'air'] as const;
    const max = Math.max(...els.map(e => damageToRoo(e)));
    expect(damageToRoo('fire')).toBe(max);
    expect(els.filter(e => damageToRoo(e) === max)).toEqual(['fire']);
  });
  it('contact with an enemy or boss is neutral damage', () => {
    expect(damageToRoo()).toBe(BASE_HIT);
  });
  it('the bar has 24 points: 6 neutral hits, 4 of fire, and never an immunity', () => {
    expect(ROO_MAX_HP).toBe(24);
    expect(CONFIG.maxHp).toBe(ROO_MAX_HP);
    expect(hitsToKill(PROFILES.roo, 'earth')).toBe(6);
    expect(hitsToKill(PROFILES.roo, 'fire')).toBe(4);
    expect(hitsToKill(PROFILES.roo, 'water')).toBeLessThan(Infinity);
    expect(damageTo(PROFILES.roo, 'water')).toBeGreaterThan(0);
  });
  it('a heart heals one neutral hit and does not exceed the maximum', () => {
    expect(HEART_HEAL).toBe(BASE_HIT);
    expect(healRoo(10)).toBe(10 + HEART_HEAL);
    expect(healRoo(ROO_MAX_HP - 1)).toBe(ROO_MAX_HP);
  });
  it('the bar: continuous fraction and low life warning (a quarter or less)', () => {
    expect(hpBarView(24, 24)).toEqual({ ratio: 1 });
    expect(hpBarView(13, 24).ratio).toBeCloseTo(13 / 24);
    expect(hpBarView(0, 24)).toEqual({ ratio: 0 });
    expect(hpBarView(99, 24).ratio).toBe(1);
  });
});

describe('life bar color', () => {
  it('green at full life, yellow at half, red near zero', () => {
    expect(hpColor(1)).toBe(HP_GREEN);
    expect(hpColor(0.5)).toBe(HP_YELLOW);
    expect(hpColor(0)).toBe(HP_RED);
  });

  it('between full and half, the color shifts from green to yellow; below, from yellow to red', () => {
    const g = (hpColor(0.75) >> 8) & 0xff; // canal verde
    expect(g).toBeGreaterThan((HP_GREEN >> 8) & 0xff); // entre o verde e o amarelo
    expect(g).toBeLessThan((HP_YELLOW >> 8) & 0xff);
    const r = (hpColor(0.25) >> 16) & 0xff; // canal vermelho
    expect(r).toBeGreaterThan((HP_RED >> 16) & 0xff);
    expect(r).toBeLessThan((HP_YELLOW >> 16) & 0xff);
  });

  it('values outside 0 to 1 are clamped', () => {
    expect(hpColor(2)).toBe(HP_GREEN);
    expect(hpColor(-1)).toBe(HP_RED);
  });
});
