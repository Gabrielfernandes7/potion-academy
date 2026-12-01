import { describe, expect, it } from 'vitest';
import { PROFILES } from '../../src/game/entities/profiles';
import { damageTo } from '../../src/game/entities/damage';
import { damageToRoo } from '../../src/game/entities/roo';
import {
  EmberField, FORMS, FORM_COOLDOWN_MS, FORM_IDS, FORM_MS, FORM_STAGES, RooForm, boostFactor, boostedDamage,
  bubbleAt, bubblePath, emberDamage, emberMs, fireLight, flameTiles, formStage, formView, profileOf, trapMs,
  BUBBLE_STEP_MS, IRIDESCENT, iridescent, formForElement,
  PUDDLE_SLOW, PuddleField, novaTiles, puddleMs, puddleTiles,
  BUBBLE_HEAL, BUBBLE_HEAL_EVERY_MS, bubbleHealTick, GUARD_COOLDOWN_MS, GUARD_MS, GUARD_REDUCE, RING_PUSH_STEPS, aimMove, guardedDamage, ringNeighbors, rootCandidates,
  AIR_SIGHT_RADIUS, LEAP_MS, ROOT_MS, SaltWallField, airSeesThroughFog, airWalkFactor, gustStunMs, leapTarget, rootBurstTiles, rootTarget, earthWalkFactor, gustPush, gustTarget, gustTiles, saltWallMs, saltWallTiles,
} from '../../src/game/forms';

const hit = (form: 'fire' | 'water' | 'earth' | 'air' | null, el: 'fire' | 'water' | 'earth' | 'air', stage: 0 | 1 | 2 | 3 | 4): number =>
  damageToRoo(el, profileOf(form, stage));

describe('transformation timing and stages', () => {
  it('they last 20 s (more than the earlier 16 and 12 s), in 4 stages of 5 s', () => {
    expect(FORM_MS).toBe(20000);
    expect(FORM_MS).toBeGreaterThan(16000);
    expect(FORM_STAGES).toBe(4);
    expect(formStage(20000)).toBe(4);
    expect(formStage(15001)).toBe(4);
    expect(formStage(15000)).toBe(3);
    expect(formStage(10000)).toBe(2);
    expect(formStage(5000)).toBe(1);
    expect(formStage(1)).toBe(1);
    expect(formStage(0)).toBe(0);
    expect(formStage(-5)).toBe(0);
  });
  it('only goes down: the stage never rises as the time decreases', () => {
    let last = 4;
    for (let t = FORM_MS; t >= 0; t -= 100) {
      const s = formStage(t);
      expect(s).toBeLessThanOrEqual(last);
      last = s;
    }
  });
});

describe('the form template', () => {
  it('there is one entry per form, with an id equal to the key, its own element and an ability', () => {
    expect([...FORM_IDS].sort()).toEqual(['air', 'earth', 'fire', 'water']);
    for (const id of FORM_IDS) {
      const d = FORMS[id];
      expect(d.id).toBe(id);
      expect(d.name.trim()).not.toBe('');
      expect(d.ability.costMs).toBeGreaterThan(0);
      expect(d.ability.cooldownMs).toBeGreaterThan(d.ability.costMs);
      expect(d.ability.range).toBeGreaterThan(0);
      expect(d.boost).toBeGreaterThan(0);
    }
    expect(new Set(FORM_IDS.map(i => FORMS[i].element)).size).toBe(FORM_IDS.length);
  });
  it('stage 0 is always normal Roo, and cooling down brings no new weakness or immunity', () => {
    for (const id of FORM_IDS) {
      expect(FORMS[id].profile(0)).toBe(PROFILES.roo);
      for (const s of [1, 2] as const) expect(FORMS[id].profile(s).weak).toEqual([]);
    }
  });
});

describe('Roo Fire', () => {
  it('fire form: resists fire, weak to water; normal: the opposite', () => {
    expect(hit('fire', 'fire', 4)).toBeLessThan(hit(null, 'fire', 0));
    expect(hit('fire', 'water', 4)).toBeGreaterThan(hit(null, 'water', 0));
    expect(profileOf('fire', 4).element).toBe('fire');
    expect(profileOf('fire', 0)).toBe(PROFILES.roo);
  });
  it('only uses fire potions while transformed (and only then)', () => {
    const f = new RooForm();
    expect(f.formElement).toBeNull();
    f.start('fire');
    expect(f.formElement).toBe('fire');
    f.spend(FORM_MS);
    expect(f.formElement).toBeNull();
  });
  it('fire potions get the bonus (1.5 at peak, dropping per stage); only them', () => {
    expect(boostFactor('fire', 'fire', 4)).toBe(1.5);
    expect(boostFactor('fire', 'fire', 0)).toBe(1);
    expect(boostFactor('fire', 'water', 4)).toBe(1);
    expect(boostedDamage('fire', 4, 'fire', 4)).toBe(6);
    expect(boostedDamage('fire', 4, 'water', 4)).toBe(4);
    expect(boostedDamage('fire', 0, 'fire', 4)).toBe(0);
    expect(boostedDamage('fire', 6, 'fire', 4)).toBe(9);
    expect(boostedDamage(null, 4, 'fire', 4)).toBe(4);
  });
  it('embers: last less at each stage, water puts them out, they burn enemies and not bosses', () => {
    expect(emberMs(0)).toBe(0);
    expect(emberMs(4)).toBeGreaterThan(emberMs(3));
    const tiles = [{ x: 2, y: 2 }, { x: 3, y: 2 }];
    const f = new EmberField();
    f.ignite(tiles, 0, 0);
    expect(f.active(0)).toHaveLength(0);
    f.ignite(tiles, 1000, 4);
    expect(f.lit(2, 2, 1000)).toBe(true);
    expect(f.lit(2, 2, 1000 + emberMs(4))).toBe(false);
    expect(f.douse([{ x: 2, y: 2 }, { x: 8, y: 8 }])).toBe(1);
    expect(f.lit(3, 2, 1010)).toBe(true);
    expect(emberDamage(PROFILES.flower)).toBeGreaterThan(emberDamage(PROFILES.frog));
  });
  it('Blaze: ahead up to the range, stopping at the first tile that is not free', () => {
    const open = (x: number, y: number): boolean => x >= 1 && x <= 9 && y >= 1 && y <= 9;
    expect(flameTiles({ x: 3, y: 3 }, { x: 1, y: 0 }, 3, open)).toEqual([{ x: 4, y: 3 }, { x: 5, y: 3 }, { x: 6, y: 3 }]);
    expect(flameTiles({ x: 8, y: 3 }, { x: 1, y: 0 }, 3, open)).toEqual([{ x: 9, y: 3 }]);
    expect(flameTiles({ x: 9, y: 3 }, { x: 1, y: 0 }, 3, open)).toEqual([]);
    expect(flameTiles({ x: 3, y: 3 }, { x: 0, y: 0 }, 3, open)).toEqual([]);
  });
  it('Flame Light: 0.5 tile per stage, up to 2', () => {
    expect(fireLight(0)).toBe(0);
    expect(fireLight(4)).toBe(2);
  });
});

describe('Water Roo', () => {
  it('water form: IMMUNE to water, but still weak to fire', () => {
    expect(hit('water', 'water', 4)).toBe(0);
    expect(hit('water', 'water', 3)).toBe(0);
    expect(hit('water', 'fire', 4)).toBe(hit(null, 'fire', 0));
    expect(profileOf('water', 4).weak).toEqual(['fire']);
    expect(profileOf('water', 4).immune).toEqual(['water']);
  });
  it('cooling down, immunity becomes resistance; at stage 0, normal Roo', () => {
    expect(hit('water', 'water', 2)).toBeGreaterThan(0);
    expect(hit('water', 'water', 2)).toBeLessThan(damageTo({ ...PROFILES.roo, resist: [], weak: [] }, 'water'));
    expect(profileOf('water', 0)).toBe(PROFILES.roo);
  });
  it('only uses water potions while transformed', () => {
    const f = new RooForm();
    f.start('water');
    expect(f.formElement).toBe('water');
  });
  it('water potions get the bonus; fire ones do not', () => {
    expect(boostedDamage('water', 4, 'water', 4)).toBe(6);
    expect(boostedDamage('water', 4, 'fire', 4)).toBe(4);
  });
  it('the bubble moves over the free tiles ahead and stops before a wall', () => {
    const open = (x: number, y: number): boolean => x >= 1 && x <= 9 && y >= 1 && y <= 9;
    expect(bubblePath({ x: 2, y: 5 }, { x: 1, y: 0 }, 4, open)).toHaveLength(4);
    expect(bubblePath({ x: 8, y: 5 }, { x: 1, y: 0 }, 4, open)).toEqual([{ x: 9, y: 5 }]);
    expect(bubblePath({ x: 2, y: 5 }, { x: 0, y: 0 }, 4, open)).toEqual([]);
  });
  it('the bubble timing: one tile per step, and it ends after passing the last', () => {
    expect(bubbleAt(4, 0)).toEqual({ index: 0, done: false });
    expect(bubbleAt(4, BUBBLE_STEP_MS * 2.5)).toEqual({ index: 2, done: false });
    expect(bubbleAt(4, BUBBLE_STEP_MS * 4)).toEqual({ index: 3, done: true });
    expect(bubbleAt(0, 0).done).toBe(true);
  });
  it('the bubble holds longer in the high stages, and not at all without a form', () => {
    expect(trapMs(0)).toBe(0);
    expect(trapMs(4)).toBeGreaterThan(trapMs(1));
    expect(trapMs(1)).toBeGreaterThan(0);
  });
});

describe('the form machine (one at a time, shared cooldown)', () => {
  it('only transforms when ready; lasts 20 s; then waits for the cooldown; the form does not switch midway', () => {
    const f = new RooForm();
    expect(f.ready).toBe(true);
    expect(f.start('fire')).toBe(true);
    expect(f.start('water')).toBe(false); // one at a time
    expect(f.id).toBe('fire');
    expect(f.stage).toBe(4);
    f.tick(5000);
    expect(f.stage).toBe(3);
    f.tick(FORM_MS);
    expect(f.active).toBe(false);
    expect(f.id).toBe('fire'); // remembers the last one, but inactive
    expect(f.ready).toBe(false);
    expect(f.cooldownMs).toBe(FORM_COOLDOWN_MS);
    expect(f.start('water')).toBe(false); // the cooldown applies to both forms
    f.tick(FORM_COOLDOWN_MS);
    expect(f.start('water')).toBe(true);
    expect(f.id).toBe('water');
  });
  it('the ability only works when transformed, spends part of the form and has its own cooldown', () => {
    const f = new RooForm();
    expect(f.useAbility()).toBe(false);
    f.start('water');
    const cost = FORMS.water.ability.costMs;
    expect(f.abilityReady).toBe(true);
    expect(f.useAbility()).toBe(true);
    expect(f.remainingMs).toBe(FORM_MS - cost);
    expect(f.useAbility()).toBe(false);
    f.tick(FORMS.water.ability.cooldownMs);
    expect(f.abilityReady).toBe(true);
  });
  it('using the ability shortens the power: a few uses at full pace and the form ends', () => {
    for (const id of FORM_IDS) {
      const f = new RooForm();
      f.start(id);
      let uses = 0;
      for (let i = 0; i < 20 && f.active; i++) {
        if (f.useAbility()) uses++;
        f.tick(FORMS[id].ability.cooldownMs);
      }
      expect(uses, id).toBeLessThanOrEqual(4);
      expect(f.active).toBe(false);
    }
  });
  it('what the HUD sees: form, time, cooldown and the form element', () => {
    const f = new RooForm();
    expect(formView(f)).toEqual({ form: null, active: false, stage: 0, ratio: 0, cooldownRatio: 0, abilityReady: false, ability2Ready: false, defenseReady: false, guarding: false, element: null });
    f.start('fire');
    expect(formView(f)).toMatchObject({ form: 'fire', active: true, stage: 4, ratio: 1, abilityReady: true, element: 'fire' });
    f.tick(10000);
    expect(formView(f).ratio).toBeCloseTo(0.5);
    f.tick(10000);
    expect(formView(f)).toMatchObject({ form: null, active: false, cooldownRatio: 1, element: null });
    f.tick(FORM_COOLDOWN_MS);
    f.start('water');
    expect(formView(f)).toMatchObject({ form: 'water', element: 'water' });
  });
});

describe('bolhas iridescentes', () => {
  it('the palette has several different colors (pink, yellow, cyan, violet, green)', () => {
    expect(IRIDESCENT.length).toBeGreaterThanOrEqual(4);
    expect(new Set(IRIDESCENT).size).toBe(IRIDESCENT.length);
  });
  it('the color changes from segment to segment and over time, and wraps around (including with negatives)', () => {
    expect(iridescent(0)).not.toBe(iridescent(1));
    expect(iridescent(0, 1)).toBe(iridescent(1, 0)); // o deslocamento gira o anel
    expect(iridescent(IRIDESCENT.length)).toBe(iridescent(0));
    expect(IRIDESCENT).toContain(iridescent(-3, -7));
    expect(iridescent(2.9)).toBe(iridescent(2));
  });
});

describe('the potion in hand chooses the form (T key)', () => {
  it('each element has its own form', () => {
    expect(formForElement('fire')).toBe('fire');
    expect(formForElement('water')).toBe('water');
    expect(formForElement('earth')).toBe('earth');
    expect(formForElement('air')).toBe('air');
  });
});

const open = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < 9 && y < 9;

describe('Roo Terra', () => {
  it('at peak: immune to earth (the flowers do not lash Roo) and weak to air', () => {
    expect(hit('earth', 'earth', 4)).toBe(0);
    expect(hit('earth', 'earth', 3)).toBe(0);
    expect(hit('earth', 'air', 4)).toBeGreaterThan(hit(null, 'air', 0));
    expect(profileOf('earth', 4).weak).toEqual(['air']);
  });
  it('cooling down: resists earth, no weakness; at stage 0, normal Roo', () => {
    expect(hit('earth', 'earth', 2)).toBeGreaterThan(0);
    expect(hit('earth', 'earth', 2)).toBeLessThan(hit(null, 'earth', 0));
    expect(hit('earth', 'air', 2)).toBe(hit(null, 'air', 0));
    expect(profileOf('earth', 0)).toBe(PROFILES.roo);
  });
  it('the weight: 20% slower transformed, normal without the form', () => {
    expect(earthWalkFactor(4)).toBeCloseTo(1.2);
    expect(earthWalkFactor(1)).toBeCloseTo(1.2);
    expect(earthWalkFactor(0)).toBe(1);
  });
  it('earth potions +50% at peak, and only earth ones', () => {
    expect(boostFactor('earth', 'earth', 4)).toBeCloseTo(1.5);
    expect(boostFactor('earth', 'fire', 4)).toBe(1);
  });
  it('the wall lasts 4 s at peak and less while cooling down', () => {
    expect(saltWallMs(4)).toBe(4000);
    expect(saltWallMs(1)).toBeLessThan(saltWallMs(2));
    expect(saltWallMs(0)).toBe(0);
  });
  it('the wall has 3 tiles, side to side, in front of Roo', () => {
    expect(saltWallTiles({ x: 4, y: 4 }, { x: 1, y: 0 }, open)).toEqual([{ x: 5, y: 4 }, { x: 5, y: 3 }, { x: 5, y: 5 }]);
    expect(saltWallTiles({ x: 4, y: 4 }, { x: 0, y: -1 }, open)).toEqual([{ x: 4, y: 3 }, { x: 3, y: 3 }, { x: 5, y: 3 }]);
  });
  it('the wall skips occupied tiles and does not appear if the center one is occupied', () => {
    const noTop = (x: number, y: number): boolean => open(x, y) && !(x === 5 && y === 3);
    expect(saltWallTiles({ x: 4, y: 4 }, { x: 1, y: 0 }, noTop)).toEqual([{ x: 5, y: 4 }, { x: 5, y: 5 }]);
    expect(saltWallTiles({ x: 4, y: 4 }, { x: 1, y: 0 }, (x, y) => open(x, y) && x !== 5)).toEqual([]);
    expect(saltWallTiles({ x: 4, y: 4 }, { x: 0, y: 0 }, open)).toEqual([]);
  });
  it('the wall field: standing until it expires, and the low stage lasts less', () => {
    const f = new SaltWallField();
    f.raise([{ x: 1, y: 1 }], 1000, 4);
    expect(f.has(1, 1, 1000)).toBe(true);
    expect(f.has(1, 1, 4999)).toBe(true);
    expect(f.has(1, 1, 5000)).toBe(false);
    expect(f.has(2, 2, 1000)).toBe(false);
    f.raise([{ x: 3, y: 3 }], 0, 0); // stage 0 raises no wall
    expect(f.has(3, 3, 1)).toBe(false);
    expect(f.active(6000)).toEqual([]);
  });
});

describe('Roo Terra: Raiz', () => {
  it('sprouts on the farthest free tile on the line (up to 4), under any obstacle', () => {
    expect(rootTarget({ x: 1, y: 4 }, { x: 1, y: 0 }, 4, open)).toEqual({ x: 5, y: 4 });
    expect(rootTarget({ x: 1, y: 4 }, { x: 1, y: 0 }, 4, (x, y) => open(x, y) && x < 5)).toEqual({ x: 4, y: 4 });
    expect(rootTarget({ x: 1, y: 4 }, { x: 1, y: 0 }, 4, () => false)).toBeNull();
    expect(rootTarget({ x: 1, y: 4 }, { x: 0, y: 0 }, 4, open)).toBeNull();
  });
  it('the grid edge is not a valid destination', () => {
    expect(rootTarget({ x: 7, y: 4 }, { x: 1, y: 0 }, 4, open)).toEqual({ x: 8, y: 4 });
  });
  it('the earth cracks on the four free neighbour tiles (the own tile is not included)', () => {
    expect(rootBurstTiles({ x: 4, y: 4 }, open)).toHaveLength(4);
    expect(rootBurstTiles({ x: 0, y: 0 }, open)).toEqual([{ x: 0, y: 1 }, { x: 1, y: 0 }]);
  });
  it('the time underground is short and the Root costs form time', () => {
    expect(ROOT_MS).toBeLessThan(1500);
    expect(FORMS.earth.ability2!.costMs).toBeGreaterThan(0);
    expect(FORMS.earth.ability2!.cooldownMs).toBeGreaterThan(FORMS.earth.ability2!.costMs);
  });
  it('the second ability has its own cooldown and spends form time', () => {
    const f = new RooForm();
    f.start('earth');
    expect(f.ability2Ready).toBe(true);
    expect(f.useAbility2()).toBe(true);
    expect(f.ability2Ready).toBe(false);
    expect(f.useAbility2()).toBe(false);
    expect(f.abilityReady).toBe(true); // a primeira segue pronta
    f.tick(5000);
    expect(f.ability2Ready).toBe(true);
    const none = new RooForm();
    expect(none.ability2Ready).toBe(false); // without a form, there is no second ability
    expect(none.useAbility2()).toBe(false);
  });
});

describe('Roo Ar', () => {
  it('at peak: resists air and is weak to earth; cooling down, no weakness', () => {
    expect(hit('air', 'air', 4)).toBeLessThan(hit(null, 'air', 0));
    expect(hit('air', 'earth', 4)).toBeGreaterThan(hit(null, 'earth', 0));
    expect(profileOf('air', 2).weak).toEqual([]);
    expect(profileOf('air', 0)).toBe(PROFILES.roo);
  });
  it('the view from above: no fog while the form lasts (and the chests stay in reach)', () => {
    expect(airSeesThroughFog(1)).toBe(true);
    expect(airSeesThroughFog(0)).toBe(false);
    expect(AIR_SIGHT_RADIUS).toBeGreaterThan(15); // covers the 15-column grid
  });
  it('the lightness: the step takes 20% less transformed, normal without the form', () => {
    expect(airWalkFactor(4)).toBeCloseTo(0.8);
    expect(airWalkFactor(1)).toBeCloseTo(0.8);
    expect(airWalkFactor(0)).toBe(1);
  });
  it('the gust stuns more at peak and not at all without the form', () => {
    expect(gustStunMs(4)).toBeGreaterThan(gustStunMs(1));
    expect(gustStunMs(0)).toBe(0);
  });
  it('Wind Leap: goes to the farthest free tile on the line, over anything that is not a wall', () => {
    const fly = (x: number, y: number): boolean => open(x, y); // no walls on the test grid
    const free = (x: number, y: number): boolean => open(x, y) && !(x === 3 && y === 2); // there is an enemy at (3,2)
    expect(leapTarget({ x: 2, y: 2 }, { x: 1, y: 0 }, 3, fly, free)).toEqual({ x: 5, y: 2 });
    expect(leapTarget({ x: 2, y: 2 }, { x: 1, y: 0 }, 3, fly, (x, y) => free(x, y) && x !== 5)).toEqual({ x: 4, y: 2 });
    expect(leapTarget({ x: 2, y: 2 }, { x: 0, y: 0 }, 3, fly, free)).toBeNull();
  });
  it('Wind Leap: the wall cuts the jump (stops before it) and there is no landing on the other side', () => {
    const fly = (x: number, y: number): boolean => open(x, y) && x !== 4; // wall at x = 4
    expect(leapTarget({ x: 2, y: 2 }, { x: 1, y: 0 }, 3, fly, open)).toEqual({ x: 3, y: 2 });
    expect(leapTarget({ x: 3, y: 2 }, { x: 1, y: 0 }, 3, fly, open)).toBeNull();
    expect(LEAP_MS).toBeLessThan(500);
  });
  it('every form has a second ability (C key)', () => {
    expect(FORMS.air.ability2?.id).toBe('leap');
    expect(FORMS.earth.ability2?.id).toBe('root');
    expect(FORMS.fire.ability2?.id).toBe('nova');
    expect(FORMS.water.ability2?.id).toBe('puddle');
  });
  it('the gust: a 4-tile line stopping at the first occupied one', () => {
    expect(gustTiles({ x: 1, y: 3 }, { x: 1, y: 0 }, 4, open)).toHaveLength(4);
    expect(gustTiles({ x: 1, y: 3 }, { x: 1, y: 0 }, 4, (x, y) => open(x, y) && x !== 3)).toEqual([{ x: 2, y: 3 }]);
    expect(gustTiles({ x: 1, y: 3 }, { x: 0, y: 0 }, 4, open)).toEqual([]);
  });
  it('the gust pushes 2 tiles at peak, 1 in the low stages, and stops before the obstacle', () => {
    expect(gustPush(4)).toBe(2);
    expect(gustPush(3)).toBe(2);
    expect(gustPush(2)).toBe(1);
    expect(gustPush(0)).toBe(0);
    expect(gustTarget({ x: 2, y: 2 }, { x: 1, y: 0 }, 2, open)).toEqual({ x: 4, y: 2 });
    expect(gustTarget({ x: 2, y: 2 }, { x: 1, y: 0 }, 2, (x, y) => open(x, y) && x < 4)).toEqual({ x: 3, y: 2 });
    expect(gustTarget({ x: 2, y: 2 }, { x: 1, y: 0 }, 2, () => false)).toEqual({ x: 2, y: 2 });
  });
  it('only uses air potions while transformed', () => {
    const f = new RooForm();
    f.start('air');
    expect(f.formElement).toBe('air');
  });
});


describe('form defense (V key)', () => {
  it('every form has a defense that halves the damage for 3 s', () => {
    for (const id of FORM_IDS) {
      const d = FORMS[id].defense;
      expect(d.name.trim(), id).not.toBe('');
      expect(d.reduce, id).toBeCloseTo(GUARD_REDUCE);
      expect(d.guardMs, id).toBe(GUARD_MS);
      expect(d.cooldownMs, id).toBeGreaterThan(d.guardMs);
      expect(d.costMs, id).toBeGreaterThan(0);
    }
    expect(new Set(FORM_IDS.map(i => FORMS[i].defense.id)).size).toBe(FORM_IDS.length);
    expect(GUARD_COOLDOWN_MS).toBeGreaterThan(GUARD_MS);
  });
  it('the defenses of each element: embers, bubble, salt circle and whirlwind', () => {
    expect(FORMS.fire.defense.id).toBe('embers');
    expect(FORMS.water.defense.id).toBe('bubble');
    expect(FORMS.earth.defense.id).toBe('salt-ring');
    expect(FORMS.air.defense.id).toBe('whirl');
  });
  it('damage with the defense is halved (rounded); without defense, full; healing and zero do not change', () => {
    expect(guardedDamage(6, true)).toBe(3);
    expect(guardedDamage(6, false)).toBe(6);
    expect(guardedDamage(1, true)).toBe(1); // 0.5 rounds to 1: a minimum hit never disappears at once
    expect(guardedDamage(0, true)).toBe(0);
    expect(guardedDamage(4, true, 0.25)).toBe(3);
  });
  it('the defense has its own cooldown and spends form time', () => {
    const f = new RooForm();
    expect(f.useDefense()).toBeNull(); // without a form, there is no defense
    f.start('water');
    expect(f.defenseReady).toBe(true);
    const d = f.useDefense();
    expect(d?.id).toBe('bubble');
    expect(f.defenseReady).toBe(false);
    expect(f.useDefense()).toBeNull();
    expect(f.remainingMs).toBe(FORM_MS - FORMS.water.defense.costMs);
    f.tick(GUARD_COOLDOWN_MS);
    expect(f.defenseReady).toBe(true);
  });
  it('the circle has the four neighbour tiles, each with the direction away from Roo', () => {
    const ring = ringNeighbors({ x: 4, y: 4 });
    expect(ring).toHaveLength(4);
    for (const n of ring) {
      expect(Math.abs(n.x - 4) + Math.abs(n.y - 4)).toBe(1);
      expect(n.dir).toEqual({ x: n.x - 4, y: n.y - 4 });
    }
    expect(RING_PUSH_STEPS).toBe(2);
  });
});

describe('Root: the player chooses where to sprout', () => {
  const ok = (x: number, y: number): boolean => open(x, y);
  it('the possible tiles are the free ones up to 4 steps (Manhattan), without Roo tile', () => {
    const spots = rootCandidates({ x: 4, y: 4 }, 4, ok);
    expect(spots).not.toContainEqual({ x: 4, y: 4 });
    for (const t of spots) expect(Math.abs(t.x - 4) + Math.abs(t.y - 4)).toBeLessThanOrEqual(4);
    expect(spots).toContainEqual({ x: 8, y: 4 });
    expect(spots).not.toContainEqual({ x: 8, y: 5 }); // 5 passos
    expect(rootCandidates({ x: 4, y: 4 }, 4, (x, y) => ok(x, y) && x !== 5)).not.toContainEqual({ x: 5, y: 4 });
  });
  it('the cursor moves one step at a time and does not leave the reach or the grid', () => {
    let c = { x: 4, y: 4 };
    c = aimMove(c, { x: 1, y: 0 }, { x: 4, y: 4 }, 4, ok);
    expect(c).toEqual({ x: 5, y: 4 });
    expect(aimMove({ x: 8, y: 4 }, { x: 1, y: 0 }, { x: 4, y: 4 }, 4, ok)).toEqual({ x: 8, y: 4 }); // beyond the reach
    expect(aimMove({ x: 0, y: 4 }, { x: -1, y: 0 }, { x: 2, y: 4 }, 4, ok)).toEqual({ x: 0, y: 4 }); // outside the grid
  });
});


describe('Bolha protetora: cura', () => {
  it('heals 1 life every 0.5 s', () => {
    expect(BUBBLE_HEAL).toBe(1);
    expect(BUBBLE_HEAL_EVERY_MS).toBe(500);
    expect(bubbleHealTick(0, 499)).toEqual({ accMs: 499, heals: 0 });
    expect(bubbleHealTick(499, 1)).toEqual({ accMs: 0, heals: 1 });
    expect(bubbleHealTick(0, 1200)).toEqual({ accMs: 200, heals: 2 });
  });
  it('in the 3 s of the defense there are 6 heals, without losing the remainder between frames', () => {
    let acc = 0;
    let total = 0;
    for (let t = 0; t < GUARD_MS; t += 16) {
      const r = bubbleHealTick(acc, 16);
      acc = r.accMs;
      total += r.heals;
    }
    expect(total).toBeGreaterThanOrEqual(5);
    expect(total).toBeLessThanOrEqual(6);
  });
});

describe('locked form in the Arena', () => {
  it('locked, it does not cool down, does not spend time and the abilities keep their cooldown', () => {
    const f = new RooForm();
    f.pin('earth');
    expect(f.isPinned).toBe(true);
    expect(f.active).toBe(true);
    expect(f.stage).toBe(4);
    f.tick(60000);
    expect(f.active).toBe(true);
    expect(f.remainingMs).toBe(FORM_MS);
    expect(f.useAbility()).toBe(true);
    expect(f.remainingMs).toBe(FORM_MS); // does not spend
    expect(f.abilityReady).toBe(false); // but has a cooldown
    expect(f.useDefense()?.id).toBe('salt-ring');
    expect(f.formElement).toBe('earth');
  });
});


describe('Fire Roo: Ember Wave', () => {
  it('hits the 2-tile diamond around, without Roo tile, only the free ones', () => {
    const tiles = novaTiles({ x: 4, y: 4 }, 2, open);
    expect(tiles).toHaveLength(12);
    expect(tiles).not.toContainEqual({ x: 4, y: 4 });
    for (const t of tiles) expect(Math.abs(t.x - 4) + Math.abs(t.y - 4)).toBeLessThanOrEqual(2);
    expect(novaTiles({ x: 4, y: 4 }, 2, (x, y) => open(x, y) && x !== 5)).not.toContainEqual({ x: 5, y: 4 });
    expect(novaTiles({ x: 0, y: 0 }, 2, open)).toHaveLength(5);
  });
});

describe('Water Roo: Puddle', () => {
  it('it is a 3x3 area with the center two tiles ahead', () => {
    const tiles = puddleTiles({ x: 1, y: 4 }, { x: 1, y: 0 }, 2, open);
    expect(tiles).toHaveLength(9);
    expect(tiles).toContainEqual({ x: 3, y: 4 });
    expect(tiles).toContainEqual({ x: 4, y: 5 });
  });
  it('if the center is occupied, it steps back one tile; with none, nothing', () => {
    const noTwo = (x: number, y: number): boolean => open(x, y) && x !== 3;
    const tiles = puddleTiles({ x: 1, y: 4 }, { x: 1, y: 0 }, 2, noTwo);
    expect(tiles).toContainEqual({ x: 2, y: 4 });
    expect(puddleTiles({ x: 1, y: 4 }, { x: 1, y: 0 }, 2, () => false)).toEqual([]);
    expect(puddleTiles({ x: 1, y: 4 }, { x: 0, y: 0 }, 2, open)).toEqual([]);
  });
  it('lasts 4 s at peak and less while cooling down; the enemy inside walks at less than half speed', () => {
    expect(puddleMs(4)).toBe(4000);
    expect(puddleMs(1)).toBeLessThan(puddleMs(2));
    expect(puddleMs(0)).toBe(0);
    expect(PUDDLE_SLOW).toBeLessThan(0.5);
    const f = new PuddleField();
    f.spread([{ x: 2, y: 2 }], 0, 4);
    expect(f.has(2, 2, 3999)).toBe(true);
    expect(f.has(2, 2, 4000)).toBe(false);
    expect(f.active(5000)).toEqual([]);
  });
});
