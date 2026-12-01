import { describe, expect, it } from 'vitest';
import { isArenaUnlocked, ARENA_BOSSES, ARENA_STAGE, ARENA_TIME_MS, arenaBoss, arenaStageDef } from '../src/game/arena';
import { canUseBomb, inArenaLoadout, setArenaLoadout } from '../src/game/loadout';
import { PROFILES } from '../src/game/entities/profiles';
import { BLOCK_TEXTURE } from '../src/game/stages/blockStyles';
import { LAST_STAGE, STAGES } from '../src/game/stages/index';
import type { BossId } from '../src/game/stages/types';

const ALL_BOSSES: BossId[] = ['belladonna', 'mandrake', 'chimera', 'lion', 'ouroboros'];

describe('Training Arena', () => {
  it('has every boss in the game, including the Green Lion, without repeats', () => {
    expect(ARENA_BOSSES.map(b => b.id).sort()).toEqual([...ALL_BOSSES].sort());
    for (const b of ARENA_BOSSES) expect(PROFILES[b.profile], b.id).toBeDefined();
  });
  it('each boss has a name, place, tip, drawing and block', () => {
    for (const b of ARENA_BOSSES) {
      for (const t of [b.name, b.place, b.tip, b.sprite]) expect(t.trim()).not.toBe('');
      expect(BLOCK_TEXTURE[b.block]).toBeTruthy();
    }
    expect(arenaBoss('lion')!.name).toBe('Leão Verde');
    expect(arenaBoss('nada')).toBeUndefined();
  });
  it('the fight is a boss stage without a door or common enemies, with plenty of time', () => {
    for (const b of ARENA_BOSSES) {
      const d = arenaStageDef(b.id);
      expect(d.kind).toBe('boss');
      expect(d.boss).toBe(b.id);
      expect(d.door).toBe(false);
      expect(d.enemies).toEqual([]);
      expect(d.time).toBe(ARENA_TIME_MS);
      expect(d.block).toBe(b.block);
    }
  });
  it('does not touch the campaign: the Arena is not a STAGES stage', () => {
    expect(ARENA_STAGE).toBe(0);
    expect(STAGES.some(s => s.name === 'ARENA' || s.chapter === 'ARENA')).toBe(false);
    expect(LAST_STAGE).toBe(STAGES.length);
    expect(() => arenaStageDef('nada' as BossId)).toThrow();
  });
  it('the Green Lion is the Library boss in the campaign and is also in the Arena', () => {
    expect(STAGES.some(s => s.boss === 'lion')).toBe(true);
    expect(arenaStageDef('lion').block).toBe('books');
  });
});

describe('training loadout', () => {
  it('in the Arena every potion is unlocked; outside it, only the owned ones', () => {
    setArenaLoadout(false);
    expect(inArenaLoadout()).toBe(false);
    expect(canUseBomb('normal')).toBe(true);
    expect(canUseBomb('remote')).toBe(false);
    setArenaLoadout(true);
    expect(canUseBomb('remote')).toBe(true);
    expect(canUseBomb('mega')).toBe(true);
    setArenaLoadout(false);
  });
});

describe('Arena unlock', () => {
  it('stays locked until the last stage is completed', () => {
    expect(isArenaUnlocked(() => false)).toBe(false);
    expect(isArenaUnlocked(s => s < LAST_STAGE)).toBe(false);
    expect(isArenaUnlocked(s => s === LAST_STAGE)).toBe(true);
  });
});
