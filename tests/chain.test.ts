import { describe, expect, it } from 'vitest';
import type { ElementId } from '../src/config';
import { chainOutcome } from '../src/game/chain';

const ELEMENTS: ElementId[] = ['fire', 'water', 'earth', 'air'];

describe('reaction between potions', () => {
  it('fire ignites the fire, water and air potions it reaches', () => {
    expect(chainOutcome('fire', 'fire')).toBe('trigger');
    expect(chainOutcome('fire', 'water')).toBe('trigger');
    expect(chainOutcome('fire', 'air')).toBe('trigger');
  });

  it('water puts out the fire potion (neutralizes, does not ignite)', () => {
    expect(chainOutcome('water', 'fire')).toBe('neutralize');
  });

  it('earth is immune: no explosion ignites or puts it out', () => {
    for (const source of ELEMENTS) expect(chainOutcome(source, 'earth')).toBe('ignore');
  });

  it('only fire ignites other potions; water, earth and air do not', () => {
    for (const source of ['water', 'earth', 'air'] as ElementId[]) {
      for (const target of ELEMENTS) {
        expect(chainOutcome(source, target), `${source} -> ${target}`).not.toBe('trigger');
      }
    }
  });

  it('water only neutralizes fire; on other potions it does nothing', () => {
    for (const target of ['water', 'earth', 'air'] as ElementId[]) {
      expect(chainOutcome('water', target)).toBe('ignore');
    }
  });
});
