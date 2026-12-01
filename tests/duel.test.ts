import { describe, expect, it } from 'vitest';
import { DUEL_MS, duelOutcome, validDuel } from '../src/game/duel';
import { arenaStageDef, duelStageDef } from '../src/game/arena';
import { retryData } from '../src/game/retry';

const up = (hp: number) => ({ hp, defeated: false });
const down = { hp: 0, defeated: true };

describe('boss duel', () => {
  it('dura 100 segundos', () => {
    expect(DUEL_MS).toBe(100000);
    expect(duelStageDef('belladonna', 'lion').time).toBe(100000);
  });
  it('the fight goes on while both are standing and time has not run out', () => {
    expect(duelOutcome(up(10), up(8), false)).toBeNull();
  });
  it('quem cai primeiro perde', () => {
    expect(duelOutcome(down, up(3), false)).toEqual({ winner: 1, reason: 'ko' });
    expect(duelOutcome(up(3), down, false)).toEqual({ winner: 0, reason: 'ko' });
  });
  it('both falling together is a draw', () => {
    expect(duelOutcome(down, down, false)).toEqual({ winner: null, reason: 'draw' });
  });
  it('time ran out: whoever has less life loses; equal life is a draw', () => {
    expect(duelOutcome(up(12), up(7), true)).toEqual({ winner: 0, reason: 'time' });
    expect(duelOutcome(up(5), up(9), true)).toEqual({ winner: 1, reason: 'time' });
    expect(duelOutcome(up(6), up(6), true)).toEqual({ winner: null, reason: 'draw' });
  });
  it('a knockout beats the clock', () => {
    expect(duelOutcome(down, up(1), true)).toEqual({ winner: 1, reason: 'ko' });
  });
  it('the two sides must be different bosses', () => {
    expect(validDuel('lion', 'mandrake')).toBe(true);
    expect(validDuel('lion', 'lion')).toBe(false);
    expect(validDuel('lion', null)).toBe(false);
  });
  it('the duel stage uses the first boss\'s floor and has no enemies or door', () => {
    const d = duelStageDef('mandrake', 'chimera');
    expect(d.theme).toBe(arenaStageDef('mandrake').theme);
    expect(d.enemies).toEqual([]);
    expect(d.door).toBe(false);
  });
  it('losing (or pressing R) restarts the same duel', () => {
    expect(retryData(0, 'lion', 0, 'chimera')).toEqual({ stage: 0, arena: 'lion', duel: 'chimera' });
    expect(retryData(0, 'lion', 0)).toEqual({ stage: 0, arena: 'lion' });
  });
  it('training with a locked transformation restarts with the same one; the duel carries no transformation', () => {
    expect(retryData(0, 'lion', 0, null, 'earth')).toEqual({ stage: 0, arena: 'lion', form: 'earth' });
    expect(retryData(0, 'lion', 0, 'chimera', 'earth')).toEqual({ stage: 0, arena: 'lion', duel: 'chimera' });
    expect(retryData(3, null, 0, null, 'air')).toEqual({ stage: 3 });
  });
});
