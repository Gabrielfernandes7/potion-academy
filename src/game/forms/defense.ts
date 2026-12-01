// Transformation defense (V key; pure): every form has a defense that lasts a few seconds and reduces the damage
// Roo takes. Each one has an effect besides the reduction:
//   fire  : Ember Shield: a ring of embers on the four surrounding tiles, burning whoever steps on it.
//   water : Protective Bubble: an iridescent bubble around Roo.
//   earth : Salt Circle: a wall on the four surrounding tiles and, when raised, pushes away whatever was on them.
//   air   : Whirlwind: a wind around that pushes neighbouring enemies one tile away.
// Pressing V again, with the defense up, lowers it early. The defense spends transformation time and has a cooldown.
import type { FormDefense } from './types';

/** How much of the damage the defense cuts (0.5 = half). */
export const GUARD_REDUCE = 0.5;
export const GUARD_MS = 3000;
export const GUARD_COOLDOWN_MS = 6000;
export const GUARD_COST_MS = 2000;

/** The damage Roo takes with the defense up: reduced, rounded, and never negative. Without defense, the full damage. */
export function guardedDamage(damage: number, guarding: boolean, reduce = GUARD_REDUCE): number {
  if (!guarding || damage <= 0) return damage;
  return Math.max(0, Math.round(damage * (1 - reduce)));
}

export const DEFENSE_FIRE: FormDefense = { id: 'embers', name: 'Escudo de brasas', short: 'ESCUDO', costMs: GUARD_COST_MS, cooldownMs: GUARD_COOLDOWN_MS, guardMs: GUARD_MS, reduce: GUARD_REDUCE };
export const DEFENSE_WATER: FormDefense = { id: 'bubble', name: 'Bolha protetora', short: 'BOLHA', costMs: GUARD_COST_MS, cooldownMs: GUARD_COOLDOWN_MS, guardMs: GUARD_MS, reduce: GUARD_REDUCE };
export const DEFENSE_EARTH: FormDefense = { id: 'salt-ring', name: 'Círculo de sal', short: 'CÍRCULO', costMs: GUARD_COST_MS, cooldownMs: GUARD_COOLDOWN_MS, guardMs: GUARD_MS, reduce: GUARD_REDUCE };
export const DEFENSE_AIR: FormDefense = { id: 'whirl', name: 'Redemoinho', short: 'VENTO', costMs: GUARD_COST_MS, cooldownMs: GUARD_COOLDOWN_MS, guardMs: GUARD_MS, reduce: GUARD_REDUCE };

/** How many tiles the Salt Circle pushes what was around, away from Roo. */
export const RING_PUSH_STEPS = 2;
/** How many tiles the Whirlwind pushes neighbouring enemies away. */
export const WHIRL_PUSH_STEPS = 1;

/** The four neighbouring tiles, each with the direction away from `at` (to push whatever is on it). */
export function ringNeighbors(at: { x: number; y: number }): Array<{ x: number; y: number; dir: { x: number; y: number } }> {
  return [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy, dir: { x: dx, y: dy } }));
}

// Water's Protective Bubble heals: 1 life every 0.5 s while the bubble lasts (up to 6 in 3 s).
export const BUBBLE_HEAL = 1;
export const BUBBLE_HEAL_EVERY_MS = 500;

/** Adds `deltaMs` to the heal clock: returns what is left on the clock and how many heals happened in this interval. */
export function bubbleHealTick(accMs: number, deltaMs: number): { accMs: number; heals: number } {
  const total = accMs + deltaMs;
  const heals = Math.floor(total / BUBBLE_HEAL_EVERY_MS);
  return { accMs: total - heals * BUBBLE_HEAL_EVERY_MS, heals };
}
