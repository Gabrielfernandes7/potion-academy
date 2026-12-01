import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { addBombSlot, addFireLevel, blastRadius, canPlace, cloneUpgrades, createUpgrades } from '../src/game/upgrades';

describe('power-ups per potion', () => {
  it('the range only applies to the selected potion', () => {
    const u = createUpgrades();
    addFireLevel(u, 'normal');
    expect(blastRadius(u, 'normal', 2)).toBe(3);
    expect(blastRadius(u, 'mega', 3)).toBe(3);
  });

  it('the flask limit is per potion', () => {
    const u = createUpgrades();
    const active = Array(CONFIG.maxBombs).fill('normal');
    expect(canPlace(u, 'normal', active)).toBe(false);
    expect(canPlace(u, 'remote', active)).toBe(true);
    addBombSlot(u, 'normal');
    expect(canPlace(u, 'normal', active)).toBe(true);
  });

  it('respects the caps and the copy is independent', () => {
    const u = createUpgrades();
    for (let i = 0; i < 20; i++) { addBombSlot(u, 'pierce'); addFireLevel(u, 'pierce'); }
    expect(u.pierce.bombsMax).toBe(CONFIG.maxBombs + CONFIG.maxBombUp);
    expect(u.pierce.fireLevel).toBe(CONFIG.maxFireUp);
    const c = cloneUpgrades(u);
    c.pierce.fireLevel = 0;
    expect(u.pierce.fireLevel).toBe(CONFIG.maxFireUp);
  });
});
