import { describe, expect, it } from 'vitest';
import { STAGE_PLATES, stagePlate } from '../src/game/stageArt';
import { STAGES } from '../src/game/stages/index';
import { PLATES, PLATE_SPRITES } from '../src/pages/plates';
import type { Ctx } from '../src/pages/bookDraw';

function fakeContext(registry: number[][]): Ctx {
  const target: Record<string, unknown> = {};
  return new Proxy(target, {
    get: (_t, name: string) => (name in target ? target[name] : (...args: unknown[]): void => { registry.push(args.filter((a): a is number => typeof a === 'number')); }),
    set: (_t, name: string, v) => { target[name] = v; return true; },
  }) as unknown as Ctx;
}

describe('the engraving that opens each stage', () => {
  it('there is one for each campaign stage, in stage order', () => {
    expect(STAGE_PLATES).toHaveLength(STAGES.length);
    expect(STAGE_PLATES).toHaveLength(20);
  });
  it('every engraving exists, and the Library uses its 4 parts, the Observatory 3 and the Tower 2, one at a time', () => {
    for (const p of STAGE_PLATES) expect(typeof PLATES[p.plate], p.plate).toBe('function');
    const variantes = (id: string): number[] => STAGE_PLATES.filter(p => p.plate === id).map(p => p.variant);
    expect(variantes('biblioteca')).toEqual([0, 1, 2, 3]);
    expect(variantes('observatorio')).toEqual([0, 1, 2]);
    expect(variantes('torre')).toEqual([0, 1]);
  });
  it('each chapter has its own look: each boss opens with the engraving of the boss or its place', () => {
    const chefe = (i: number): string => stagePlate(i).plate;
    expect(chefe(4)).toBe('poco'); // Quimera
    expect(chefe(8)).toBe('duelo'); // Belladona
    expect(chefe(12)).toBe('biblioteca'); // Green Lion
    expect(chefe(16)).toBe('ciclo'); // Ouroboros
    expect(chefe(20)).toBe('retorno'); // Mandrake and the gate
  });
  it('the Arena and the duel use the duel engraving; a stage outside the range too', () => {
    expect(stagePlate(0).plate).toBe('duelo');
    expect(stagePlate(99).plate).toBe('duelo');
  });
  it('each engraving runs at several instants and variants, without errors and without NaN', () => {
    for (const p of STAGE_PLATES) {
      for (const t of [0, 1.3, 7.9, 33]) {
        const reg: number[][] = [];
        expect(() => PLATES[p.plate](fakeContext(reg), t, {}, p.variant), `${p.plate}/${p.variant} t=${t}`).not.toThrow();
        expect(reg.length).toBeGreaterThan(10);
        // a single assertion per engraving: one expect per number (hundreds of thousands) cost ~2 s and not the game
        const ruins = reg.filter(args => args.some(n => !Number.isFinite(n))).map(args => args.join(','));
        expect(ruins, `${p.plate}/${p.variant} t=${t}`).toEqual([]);
      }
    }
  });
  it('the place engravings ask for the sprites of the enemies and bosses they show', () => {
    for (const k of ['chimera_idle_0', 'lion_idle_0', 'enemy_lantern', 'enemy_clock', 'enemy_owl']) expect(PLATE_SPRITES).toContain(k);
  });
});
