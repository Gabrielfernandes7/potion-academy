import { describe, expect, it } from 'vitest';
import { createUpgrades } from '../src/game/upgrades';
import { carryForward, doorOutcome, startingState } from '../src/game/stageFlow';
import type { Carry } from '../src/game/types';

const MAX = 24;

describe('stage start', () => {
  it('without carry (stage 1), starts with full life and nothing earned', () => {
    const s = startingState(undefined, MAX);
    expect(s.hp).toBe(MAX);
    expect(s.speedUp).toBe(0);
    expect(s.bombType).toBe('normal');
  });

  it('with carry, receives what came from the previous stage', () => {
    const carry: Carry = {
      hp: 10, upgrades: createUpgrades(), speedUp: 2, bombType: 'mega',
    };
    const s = startingState(carry, MAX);
    expect(s).toMatchObject({ hp: 10, speedUp: 2, bombType: 'mega' });
  });

  it('the upgrades are copied: the new stage does not touch the previous object', () => {
    const carry: Carry = { hp: 5, upgrades: createUpgrades(), speedUp: 0, bombType: 'normal' };
    const s = startingState(carry, MAX);
    s.upgrades.normal.fireLevel = 99;
    expect(carry.upgrades.normal.fireLevel).not.toBe(99);
  });
});

describe('what leaves the stage', () => {
  const now = { hp: 10, upgrades: createUpgrades(), speedUp: 1, bombType: 'mega' as const };

  it('leva vida, velocidade e frasco', () => {
    const c = carryForward(now, 0, MAX);
    expect(c).toMatchObject({ hp: 10, speedUp: 1, bombType: 'mega' });
  });

  it('the passage heal does not exceed the maximum', () => {
    expect(carryForward(now, 100, MAX).hp).toBe(MAX);
    expect(carryForward(now, 3, MAX).hp).toBe(13);
  });

  it('the carry is a copy of the upgrades, not the same object', () => {
    const c = carryForward(now, 0, MAX);
    expect(c.upgrades).not.toBe(now.upgrades);
  });
});

describe('porta', () => {
  it('on the middle stages, the door leads to the passage', () => {
    expect(doorOutcome(1, 12)).toBe('passage');
    expect(doorOutcome(11, 12)).toBe('passage');
  });

  it('on the last stage, the door ends the story', () => {
    expect(doorOutcome(12, 12)).toBe('finish');
  });
});
