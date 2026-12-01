import { describe, expect, it } from 'vitest';
import {
  MANDRAKE_DAMAGE, lineTiles, mandrakeCooldown, pickMandrakeSkill, ringTiles, shriekPlan,
} from '../../../src/game/entities/bosses/mandrake/rules';
import { MANDRAKE_LINES, pickMandrakeLine } from '../../../src/game/entities/bosses/mandrake/lines';
import { damageTo } from '../../../src/game/entities/damage';
import { PROFILES } from '../../../src/game/entities/profiles';

const open = (x: number, y: number): boolean => x >= 1 && x <= 10 && y >= 1 && y <= 10;
const sorted = (a: number[]): number[] => [...a].sort((p, q) => p - q);

describe('Mandrake: damage by element', () => {
  it('fire is the weakness; earth and water are only resisted (no immunity or heal)', () => {
    expect(MANDRAKE_DAMAGE.fire).toBeGreaterThan(MANDRAKE_DAMAGE.air);
    expect(MANDRAKE_DAMAGE.air).toBeGreaterThan(MANDRAKE_DAMAGE.earth);
    expect(MANDRAKE_DAMAGE.earth).toBe(damageTo(PROFILES.mandrake, 'earth'));
    expect(MANDRAKE_DAMAGE.earth).toBeGreaterThanOrEqual(1);
    expect(MANDRAKE_DAMAGE.water).toBeGreaterThanOrEqual(1);
    expect(MANDRAKE_DAMAGE.water).toBeLessThan(MANDRAKE_DAMAGE.air);
  });
});

describe('Mandrake: ability choice', () => {
  it('nunca repete a anterior', () => {
    for (let i = 0; i < 80; i++) {
      expect(pickMandrakeSkill(2, 'roots', true, () => i / 80)).not.toBe('roots');
    }
  });
  it('Shriek and Sprouts only exist in phase 2; Sprouts only if another flower fits', () => {
    for (let i = 0; i < 60; i++) {
      const s = pickMandrakeSkill(1, null, true, () => i / 60);
      expect(['shriek', 'sprouts']).not.toContain(s);
      expect(pickMandrakeSkill(2, null, false, () => i / 60)).not.toBe('sprouts');
    }
  });
  it('phase 2 acts faster', () => {
    expect(mandrakeCooldown(2)).toBeLessThan(mandrakeCooldown(1));
  });
});

describe('Mandrake: areas', () => {
  it('roots cover the whole row up to the wall', () => {
    const t = lineTiles(5, 5, true, open);
    expect(sorted(t.map(p => p.x))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(t.every(p => p.y === 5)).toBe(true);
  });
  it('roots stop at obstacles', () => {
    const t = lineTiles(5, 5, true, (x, y) => open(x, y) && x !== 7);
    expect(Math.max(...t.map(p => p.x))).toBe(6);
  });
  it('the tide ring is d steps away and leaves the band free', () => {
    const c = { x: 5, y: 5 };
    const ring = ringTiles(c, 3, open, 'vertical');
    for (const t of ring) {
      expect(Math.abs(t.x - 5) + Math.abs(t.y - 5)).toBe(3);
      expect(t.x).not.toBe(5);
    }
    expect(ring.length).toBeGreaterThan(0);
  });
});

describe('Mandrake: Shriek', () => {
  const all = Array.from({ length: 100 }, (_, i) => ({ x: (i % 10) + 1, y: Math.floor(i / 10) + 1 }));
  it('there are safe tiles within reach, never the player tile, and the rest is dangerous', () => {
    const player = { x: 5, y: 5 };
    const { danger, safe } = shriekPlan(all, player, 3, Math.random);
    expect(safe).toHaveLength(3);
    for (const s of safe) {
      const d = Math.abs(s.x - 5) + Math.abs(s.y - 5);
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(3);
    }
    expect(danger.some(t => t.x === 5 && t.y === 5)).toBe(true);
    expect(danger.length + safe.length).toBe(all.length);
  });
});

describe('Mandrake lines', () => {
  it('every line is short and the roll never overflows', () => {
    for (const [kind, list] of Object.entries(MANDRAKE_LINES)) {
      expect(list.length, kind).toBeGreaterThan(0);
      for (const line of list) expect(line.length, line).toBeLessThanOrEqual(28);
    }
    expect(pickMandrakeLine('hurt', 0.999)).toBe(MANDRAKE_LINES.hurt[MANDRAKE_LINES.hurt.length - 1]);
  });
});
