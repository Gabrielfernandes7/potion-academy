import { afterEach, describe, expect, it } from 'vitest';
import { canUseBomb, isBlockedBomb, setArenaLoadout, setFormElement } from '../src/game/loadout';

afterEach(() => { setArenaLoadout(false); setFormElement(null); });

describe('potions Roo can use', () => {
  it('in water form, only the Water Potion works (even in the Arena); when it ends, all come back', () => {
    setArenaLoadout(true);
    expect(canUseBomb('mega')).toBe(true);
    setFormElement('water');
    expect(isBlockedBomb('mega')).toBe(false);
    for (const t of ['normal', 'pierce', 'remote'] as const) {
      expect(isBlockedBomb(t), t).toBe(true);
      expect(canUseBomb(t), t).toBe(false);
    }
    setFormElement(null);
    for (const t of ['normal', 'mega', 'pierce', 'remote'] as const) expect(canUseBomb(t), t).toBe(true);
  });

  it('in fire form, only the Fire Potion works', () => {
    setArenaLoadout(true);
    setFormElement('fire');
    expect(canUseBomb('normal')).toBe(true);
    expect(canUseBomb('mega')).toBe(false);
  });

  it('outside the Arena, the potion must be learned and cannot be blocked by the form', () => {
    expect(canUseBomb('remote')).toBe(false); // not learned yet (empty storage only has fire)
    expect(canUseBomb('normal')).toBe(true);
  });
});
