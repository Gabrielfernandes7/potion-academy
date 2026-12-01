import { describe, expect, it } from 'vitest';
import { touchButtonsShown } from '../src/input/touchContext';

describe('touchButtonsShown (#18)', () => {
  it('at the start, only the essentials: no DETONAR, HABILIDADE or TROCAR FRASCO', () => {
    expect(touchButtonsShown({ formActive: false, hasRemote: false, ownedPotions: 1 })).toEqual({
      detonate: false,
      ability: false,
      cycle: false,
    });
  });

  it('DETONAR comes in with the Air potion', () => {
    expect(touchButtonsShown({ formActive: false, hasRemote: true, ownedPotions: 4 }).detonate).toBe(true);
  });

  it('TROCAR FRASCO comes in with the second potion', () => {
    expect(touchButtonsShown({ formActive: false, hasRemote: false, ownedPotions: 2 }).cycle).toBe(true);
  });

  it('HABILIDADE only appears when transformed', () => {
    expect(touchButtonsShown({ formActive: true, hasRemote: false, ownedPotions: 1 }).ability).toBe(true);
  });
});
