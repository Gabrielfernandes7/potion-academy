import { describe, expect, it } from 'vitest';
import {
  CHIMERA_DAMAGE, CHIMERA_HP, chimeraCooldown, pickChimeraSkill, slideDestination, spitTiles, stepsFrom, waveBands, waveGapRow,
} from '../../../src/game/entities/bosses/chimera/rules';
import { CHIMERA_LINES, pickChimeraLine } from '../../../src/game/entities/bosses/chimera/lines';
import { PROFILES } from '../../../src/game/entities/profiles';
import { hitsToKill } from '../../../src/game/entities/damage';

const open = (x: number, y: number): boolean => x >= 1 && x <= 13 && y >= 1 && y <= 11;

describe('Chimera: damage by element', () => {
  it('earth is the weakness, water runs off (immune) and fire and air hurt normally', () => {
    expect(PROFILES.chimera.weak).toEqual(['earth']);
    expect(PROFILES.chimera.immune).toEqual(['water']);
    expect(CHIMERA_DAMAGE.water).toBe(0);
    expect(CHIMERA_DAMAGE.earth).toBeGreaterThan(CHIMERA_DAMAGE.fire);
    expect(CHIMERA_DAMAGE.fire).toBe(CHIMERA_DAMAGE.air);
    expect(CHIMERA_DAMAGE.fire).toBeGreaterThanOrEqual(1);
  });
  it('fire (the starting potion) beats it in a few hits; water never does', () => {
    expect(hitsToKill(PROFILES.chimera, 'water')).toBe(Infinity);
    expect(hitsToKill(PROFILES.chimera, 'fire')).toBeLessThanOrEqual(8);
    expect(hitsToKill(PROFILES.chimera, 'earth')).toBeLessThan(hitsToKill(PROFILES.chimera, 'fire'));
    expect(CHIMERA_HP).toBe(PROFILES.chimera.maxHp);
  });
  it('fire is not its weakness (the other bosses have it)', () => {
    expect(PROFILES.chimera.weak).not.toContain('fire');
  });
});

describe('Chimera: ability choice', () => {
  it('nunca repete a anterior', () => {
    for (let i = 0; i < 80; i++) expect(pickChimeraSkill(2, 'spit', () => i / 80)).not.toBe('spit');
  });
  it('the Wave only exists in phase 2', () => {
    for (let i = 0; i < 60; i++) expect(pickChimeraSkill(1, null, () => i / 60)).not.toBe('wave');
    const seen = new Set(Array.from({ length: 80 }, (_, i) => pickChimeraSkill(2, null, () => i / 80)));
    expect(seen.has('wave')).toBe(true);
  });
  it('phase 2 acts faster, but always after the 1.2 s warning', () => {
    expect(chimeraCooldown(2)).toBeLessThan(chimeraCooldown(1));
    expect(chimeraCooldown(2)).toBeGreaterThan(1200);
  });
});

describe('Quimera: Cuspe', () => {
  it('in a straight line it passes through the player and continues to the wall', () => {
    const t = spitTiles({ x: 12, y: 5 }, { x: 8, y: 5 }, open);
    expect(t.map(p => p.x)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(t.every(p => p.y === 5)).toBe(true);
  });
  it('diagonally it also covers the player tile', () => {
    const t = spitTiles({ x: 10, y: 10 }, { x: 7, y: 7 }, open);
    expect(t).toContainEqual({ x: 7, y: 7 });
    expect(t).not.toContainEqual({ x: 10, y: 10 });
  });
  it('stops at obstacles and has no repeated tiles', () => {
    const t = spitTiles({ x: 12, y: 5 }, { x: 8, y: 5 }, (x, y) => open(x, y) && x !== 6);
    expect(Math.min(...t.map(p => p.x))).toBe(7);
    expect(new Set(t.map(p => `${p.x},${p.y}`)).size).toBe(t.length);
  });
  it('with no direction (same tile) it does not spit', () => {
    expect(spitTiles({ x: 5, y: 5 }, { x: 5, y: 5 }, open)).toEqual([]);
  });
});

describe('Quimera: Escorrer', () => {
  it('resurfaces near the player, never on the player tile', () => {
    for (let i = 0; i < 50; i++) {
      const d = slideDestination({ x: 7, y: 6 }, open, () => i / 50)!;
      const dist = Math.abs(d.x - 7) + Math.abs(d.y - 6);
      expect(dist).toBeGreaterThanOrEqual(2);
      expect(dist).toBeLessThanOrEqual(4);
    }
  });
  it('with no free tile, returns null', () => {
    expect(slideDestination({ x: 7, y: 6 }, () => false)).toBeNull();
  });
});

describe('Quimera: Onda', () => {
  it('the bands cover the whole field, except the dry row', () => {
    const bands = waveBands(15, 13, true, 4, open);
    const all = bands.flat();
    expect(all.some(t => t.y === 4)).toBe(false);
    expect(new Set(all.map(t => t.x))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]));
    expect(bands.length).toBe(7);
  });
  it('sweeps from the left or the right, two columns at a time', () => {
    const l = waveBands(15, 13, true, 4, open);
    expect(Math.max(...l[0].map(t => t.x))).toBe(2);
    const r = waveBands(15, 13, false, 4, open);
    expect(Math.min(...r[0].map(t => t.x))).toBe(12);
  });
  it('the dry row is never the player row and has a free tile within 4 steps', () => {
    for (let py = 1; py <= 11; py++) {
      const gap = waveGapRow({ x: 7, y: py }, 13, open, () => 0.3);
      expect(gap).toBeGreaterThanOrEqual(1);
      expect(gap).toBeLessThanOrEqual(11);
      expect(gap).not.toBe(py);
      const reach = stepsFrom({ x: 7, y: py }, open, 4);
      const inGap = [...reach.entries()].filter(([k]) => k.endsWith(`,${gap}`));
      expect(inGap.length).toBeGreaterThan(0);
    }
  });
  it('picks the row closest to the free player', () => {
    expect(waveGapRow({ x: 7, y: 6 }, 13, open, () => 0)).toBe(5);
    expect(waveGapRow({ x: 7, y: 1 }, 13, open)).toBe(2);
  });
  it('crates in the way: only what the player reaches counts; boxed in, the player row stays dry', () => {
    const walled = (x: number, y: number): boolean => open(x, y) && y === 6;
    expect(waveGapRow({ x: 7, y: 6 }, 13, walled)).toBe(6);
    const corridor = (x: number, y: number): boolean => open(x, y) && (y === 6 || x === 7);
    const gap = waveGapRow({ x: 7, y: 6 }, 13, corridor, () => 0);
    expect(Math.abs(gap - 6)).toBe(1);
  });
});

describe('Quimera: alcance', () => {
  it('stepsFrom conta passos pelas casas livres e respeita o limite', () => {
    const r = stepsFrom({ x: 5, y: 5 }, open, 2);
    expect(r.get('5,5')).toBe(0);
    expect(r.get('6,5')).toBe(1);
    expect(r.get('7,5')).toBe(2);
    expect(r.get('8,5')).toBeUndefined();
    expect(r.get('6,6')).toBe(2);
  });
});

describe('Chimera lines', () => {
  it('every line is short and the roll never overflows', () => {
    for (const [kind, list] of Object.entries(CHIMERA_LINES)) {
      expect(list.length, kind).toBeGreaterThan(0);
      for (const line of list) expect(line.length, line).toBeLessThanOrEqual(28);
    }
    expect(pickChimeraLine('hurt', 0.999)).toBe(CHIMERA_LINES.hurt[CHIMERA_LINES.hurt.length - 1]);
  });
});
