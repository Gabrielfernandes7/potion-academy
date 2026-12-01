// Boss duel in the Arena (pure, testable): two bosses fight each other, without Roo, to test balance.
// Lasts at most DUEL_MS. Whoever falls first loses; if time runs out with both standing, whoever has
// less life (in points) loses; equal life is a draw.
import type { BossId } from './stages/types';

export const DUEL_MS = 100000;

export interface Duelist { hp: number; defeated: boolean }

export type DuelOutcome =
  | { winner: 0 | 1; reason: 'ko' | 'time' }
  | { winner: null; reason: 'draw' };

/** The result now, or null if the fight goes on. `timeUp` = time ran out. */
export function duelOutcome(a: Duelist, b: Duelist, timeUp: boolean): DuelOutcome | null {
  if (a.defeated && b.defeated) return { winner: null, reason: 'draw' }; // fell at the same instant
  if (a.defeated) return { winner: 1, reason: 'ko' };
  if (b.defeated) return { winner: 0, reason: 'ko' };
  if (!timeUp) return null;
  if (a.hp === b.hp) return { winner: null, reason: 'draw' };
  return { winner: a.hp > b.hp ? 0 : 1, reason: 'time' };
}

/** Are the two sides of the duel always different bosses? (the same boss against itself does not help testing) */
export function validDuel(a: BossId | null | undefined, b: BossId | null | undefined): boolean {
  return !!a && !!b && a !== b;
}
