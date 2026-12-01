import { describe, expect, it } from 'vitest';
import { MANUSCRIPT, GROUPS, cardStats, elementLabel, entryById, isEntryOpen, statsOf } from '../src/game/manuscript';
import { PROFILES } from '../src/game/entities/profiles';
import { STAGES } from '../src/game/stages/index';

describe('alchemist manuscript', () => {
  it('unique ids and every group has a name', () => {
    expect(new Set(MANUSCRIPT.map(e => e.id)).size).toBe(MANUSCRIPT.length);
    for (const e of MANUSCRIPT) expect(GROUPS[e.group], e.id).toBeDefined();
  });
  it('there is one page for each character in the damage table', () => {
    const covered = new Set(MANUSCRIPT.map(e => e.profile).filter(Boolean));
    for (const id of Object.keys(PROFILES)) expect(covered.has(id as keyof typeof PROFILES), id).toBe(true);
  });
  it('each page has texts, at least one ability and a valid stage', () => {
    for (const e of MANUSCRIPT) {
      expect(e.name.trim()).not.toBe('');
      expect(e.note.length, e.id).toBeGreaterThan(30);
      expect(e.abilities.length, e.id).toBeGreaterThan(0);
      for (const h of e.abilities) { expect(h.name).not.toBe(''); expect(h.text.length).toBeGreaterThan(20); }
      expect(e.sprite.frames.length).toBeGreaterThan(0);
      expect(e.stage).toBeGreaterThanOrEqual(1);
      expect(e.stage).toBeLessThanOrEqual(STAGES.length);
    }
  });
  it('the bosses open on the boss stage', () => {
    const bossStage = (boss: string): number => STAGES.findIndex(s => s.boss === boss) + 1;
    expect(entryById('quimera')!.stage).toBe(bossStage('chimera'));
    expect(entryById('belladona')!.stage).toBe(bossStage('belladonna'));
    expect(entryById('mandragora')!.stage).toBe(bossStage('mandrake'));
  });
  it('the pages open with progress; the stage 1 ones are already open', () => {
    const nothing = (): boolean => false;
    expect(MANUSCRIPT.filter(e => isEntryOpen(e, nothing)).map(e => e.id)).toEqual(['roo', 'roo-fire', 'anselmo', 'sapo', 'salamandra']);
    expect(isEntryOpen(entryById('roo-aqua')!, s => s <= 1)).toBe(false); // water is learned on stage 2
    expect(isEntryOpen(entryById('roo-aqua')!, s => s <= 2)).toBe(true);
    expect(isEntryOpen(entryById('roo-terra')!, s => s <= 3)).toBe(false);
    expect(isEntryOpen(entryById('roo-terra')!, s => s <= 4)).toBe(true);
    expect(isEntryOpen(entryById('roo-ar')!, s => s <= 4)).toBe(false);
    expect(isEntryOpen(entryById('roo-ar')!, s => s <= 5)).toBe(true);
    expect(isEntryOpen(entryById('quimera')!, s => s <= 4)).toBe(true);
    expect(isEntryOpen(entryById('mandragora')!, s => s <= 4)).toBe(false);
  });
  it('strength, weakness and life come from the table: the Chimera is weak to earth and immune to water', () => {
    const q = statsOf(entryById('quimera')!)!;
    expect(q.weakness).toEqual(['earth']);
    expect(q.strength.immune).toEqual(['water']);
    expect(q.life).toBe(PROFILES.chimera.maxHp);
    expect(q.receives).toEqual({ fire: 1, water: 0, earth: 1.5, air: 1 });
    const roo = statsOf(entryById('roo')!)!;
    expect(roo.weakness).toEqual(['fire']);
    expect(roo.strength.resists).toContain('water');
  });
  it('Anselmo does not fight: no numbers', () => {
    expect(statsOf(entryById('anselmo')!)).toBeNull();
  });
  it('the attribute shows the symbol and the alchemical name', () => {
    expect(cardStats(PROFILES.chimera).attribute).toMatchObject({ symbol: '/svg/alchemy-water.svg', alchemy: 'Mercúrio' });
    expect(elementLabel('fire')).toBe('FOGO (Enxofre)');
  });
});

describe('manuscript: Fire Roo and Green Lion', () => {
  it('the Fire Roo page shows the transformation profile: resists fire, weak to water', () => {
    const e = entryById('roo-fire')!;
    expect(e.profile).toBeUndefined();
    const s = statsOf(e)!;
    expect(s.strength.resists).toContain('fire');
    expect(s.weakness).toEqual(['water']);
    expect(s.attribute.element).toBe('fire');
    expect(s.receives.fire).toBeLessThan(1);
    expect(s.receives.water).toBeGreaterThan(1);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/Labareda.*|Brasas/);
    expect(e.sprite.frames).toHaveLength(8);
  });
  it('the Green Lion page opens when the Library is reached (stage 12)', () => {
    const e = entryById('leao')!;
    expect(e.sealed).toBeFalsy();
    expect(isEntryOpen(e, (f) => f >= 12)).toBe(true);
    expect(isEntryOpen(e, (f) => f < 12)).toBe(false);
    const s = statsOf(e)!;
    expect(s.weakness).toEqual(['air']);
    expect(s.strength.immune).toEqual(['earth']);
  });
  it('beating a boss in the Arena opens its page even before the stage', () => {
    const q = entryById('quimera')!;
    expect(isEntryOpen(q, () => false)).toBe(false);
    expect(isEntryOpen(q, () => false, ['chimera'])).toBe(true);
  });
});

describe('manuscript: link with the Arena', () => {
  it('every Arena boss has its own page, linked by the boss id', async () => {
    const { ARENA_BOSSES } = await import('../src/game/arena');
    for (const b of ARENA_BOSSES) {
      const page = MANUSCRIPT.find(e => e.arenaId === b.id);
      expect(page, b.id).toBeDefined();
      expect(page!.profile, b.id).toBe(b.profile);
    }
  });
});

describe('manuscrito: Roo Terra e Roo Ar', () => {
  it('Earth: immune to earth, weak to air, with the Salt Wall', () => {
    const e = entryById('roo-terra')!;
    const s = statsOf(e)!;
    expect(s.strength.immune).toEqual(['earth']);
    expect(s.weakness).toEqual(['air']);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/Muro de sal/);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/Raiz/);
    expect(e.sprite.frames[0]).toBe('roo_earth_4_down_0_0');
  });
  it('Air: resists air, weak to earth, with the Gust and the view from above', () => {
    const e = entryById('roo-ar')!;
    const s = statsOf(e)!;
    expect(s.strength.resists).toEqual(['air']);
    expect(s.weakness).toEqual(['earth']);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/Sopro/);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/visão de cima/);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/Salto de vento/);
    expect(e.sprite.frames[0]).toBe('roo_air_4_down_0_0');
  });
});

describe('manuscript: Water Roo', () => {
  it('shows the water form profile: immune to water, weak to fire, with the Soap Bubble', () => {
    const e = entryById('roo-aqua')!;
    const s = statsOf(e)!;
    expect(s.strength.immune).toEqual(['water']);
    expect(s.weakness).toEqual(['fire']);
    expect(s.attribute.element).toBe('water');
    expect(s.receives.water).toBe(0);
    expect(e.abilities.map(h => h.name).join(' ')).toMatch(/Bolha de sabão/);
    expect(e.sprite.frames).toHaveLength(8);
    expect(e.sprite.frames[0]).toBe('roo_water_4_down_0_0');
  });
  it('the fire page says only the Fire Potion responds to the form', () => {
    expect(entryById('roo-fire')!.abilities.map(h => h.name).join(' ')).toMatch(/Só a chama/);
  });
});
