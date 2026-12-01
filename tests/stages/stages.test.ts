import { describe, expect, it } from 'vitest';
import { ENEMY_TYPES, isImmune } from '../../src/game/entities/enemies/defs';
import { LAST_STAGE, STAGES, stageDef } from '../../src/game/stages/index';

describe('fases', () => {
  it('there are twenty: Valley (three and the well), Tower (three and the duel), Library (three and the Lion), Observatory (three and the dome), Return (three and the garden)', () => {
    expect(STAGES.map(s => s.kind)).toEqual(['lab', 'crypt', 'crypt', 'boss', 'crypt', 'crypt', 'crypt', 'boss', 'crypt', 'crypt', 'crypt', 'boss', 'crypt', 'crypt', 'crypt', 'boss', 'crypt', 'crypt', 'crypt', 'garden']);
    expect(LAST_STAGE).toBe(20);
  });

  it('stage 1 has no ghosts or evil flowers', () => {
    const kinds = stageDef(1).enemies.map(e => e.kind);
    expect(kinds).not.toContain('ghost');
    expect(kinds).not.toContain('flower');
  });

  it('the bosses: Chimera in the Valley, Belladonna in the Tower, Lion in the Library, Ouroboros in the Observatory, Mandrake in the garden', () => {
    expect(stageDef(4).boss).toBe('chimera');
    expect(stageDef(8).boss).toBe('belladonna');
    expect(stageDef(12).boss).toBe('lion');
    expect(stageDef(16).boss).toBe('ouroboros');
    expect(stageDef(20).boss).toBe('mandrake');
    expect(STAGES.filter(s => s.boss)).toHaveLength(5);
  });

  it('boss stages without a door (Well and Duel) have no common enemies', () => {
    for (const s of STAGES) {
      expect(s.door).toBe(s.kind !== 'boss');
      if (s.kind === 'boss') expect(s.enemies).toHaveLength(0);
    }
  });

  it('the garden only has the flowers the Mandrake makes sprout; the hall has ghosts', () => {
    expect(stageDef(20).enemies.map(e => e.kind)).toEqual(['flower']);
    expect(stageDef(20).enemies[0].start).toBe(0);
    expect(stageDef(2).enemies.map(e => e.kind)).toContain('ghost');
  });

  it('each enemy rule is consistent: start within the maximum; flowers do not multiply', () => {
    for (const s of STAGES) {
      for (const r of s.enemies) {
        expect(r.start).toBeLessThanOrEqual(r.max);
        if (ENEMY_TYPES[r.kind].rooted) expect(r.every).toBeUndefined();
      }
    }
  });

  it('stageDef clamps numbers outside the range', () => {
    expect(stageDef(0).kind).toBe('lab');
    expect(stageDef(99).kind).toBe('garden');
  });
});

describe('inimigos', () => {
  it('the ghost passes through walls and is slower than the frog', () => {
    expect(ENEMY_TYPES.ghost.passWalls).toBe(true);
    expect(ENEMY_TYPES.frog.passWalls).toBe(false);
    expect(ENEMY_TYPES.ghost.moveInterval).toBeGreaterThan(ENEMY_TYPES.frog.moveInterval);
  });

  it('the evil flower is fixed and immune to water, and only to water', () => {
    expect(ENEMY_TYPES.flower.rooted).toBe(true);
    expect(isImmune('flower', 'water')).toBe(true);
    for (const e of ['fire', 'earth', 'air'] as const) expect(isImmune('flower', e)).toBe(false);
  });

  it('frogs are immune to nothing; ghosts only to Earth', () => {
    for (const e of ['fire', 'water', 'earth', 'air'] as const) {
      expect(isImmune('frog', e)).toBe(false);
      expect(isImmune('ghost', e)).toBe(e === 'earth');
    }
  });
});
