// Pure rules of the Ouroboros (no Phaser): the rotating weakness, damage by element, choice of abilities and the rings.
// The texts live in lines.ts and the visual behavior in OuroborosController.ts.
//
// The Ouroboros is the serpent that devours its own tail: the cycle, the end that is a beginning. Its weakness is not fixed: it rotates
// through the four elements, one per cycle (fire, earth, water, air), and the element it wears is the current weakness.
// The opposite element in the cycle (two steps ahead) it devours: it feels nothing.
import type { ElementId } from '../../../../config';
import type { BossPhase } from '../common';
import { PROFILES } from '../../profiles';
import { random } from '../../../rng';

export const OUROBOROS_NAME = 'OUROBOROS';
export const OUROBOROS_HP = PROFILES.ouroboros.maxHp;

/** The order of the cycle: each element is the weakness for a while, and the next comes after. */
export const ELEMENT_CYCLE: readonly ElementId[] = ['fire', 'earth', 'water', 'air'];

/** How long each weakness lasts (ms): shorter in fury. */
export function cycleMs(phase: BossPhase): number {
  return phase === 1 ? 9000 : 6500;
}

/** The weak element in cycle number `index` (any integer; wraps around). */
export function weakAt(index: number): ElementId {
  const n = ELEMENT_CYCLE.length;
  return ELEMENT_CYCLE[((Math.floor(index) % n) + n) % n];
}

export const OUROBOROS_HIT_WEAK = 4; // damage on the current element
export const OUROBOROS_HIT_NEUTRAL = 1; // damage on the neighbouring elements in the cycle
// the opposite (two steps ahead) deals no damage: it devours it and heals
export const OUROBOROS_DEVOUR_HEAL = 1;

/** Damage of an explosion of `element` when the current weakness is `weak`. */
export function ouroborosDamage(element: ElementId, weak: ElementId): number {
  const n = ELEMENT_CYCLE.length;
  const diff = ((ELEMENT_CYCLE.indexOf(element) - ELEMENT_CYCLE.indexOf(weak)) % n + n) % n;
  if (diff === 0) return OUROBOROS_HIT_WEAK;
  if (diff === 2) return 0;
  return OUROBOROS_HIT_NEUTRAL;
}

export type OuroborosSkill = 'ring' | 'bite' | 'cycle';

export function ouroborosCooldown(phase: BossPhase): number {
  return phase === 1 ? 3200 : 2100;
}

/** Rolls the next ability: never repeats the previous one; the Cycle only exists in fury. */
export function pickOuroborosSkill(phase: BossPhase, last: OuroborosSkill | null, rng: () => number = random): OuroborosSkill {
  const weights: Array<[OuroborosSkill, number]> = phase === 1
    ? [['ring', 0.55], ['bite', 0.45]]
    : [['ring', 0.35], ['bite', 0.3], ['cycle', 0.35]];
  const pool = weights.filter(([s]) => s !== last);
  const total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [skill, w] of pool) {
    roll -= w;
    if (roll < 0) return skill;
  }
  return pool[pool.length - 1][0];
}

/**
 * A ring around `center`: the free tiles exactly `radius` tiles away (Chebyshev), forming a hollow square.
 * The serpent surrounds the place: whoever is inside or outside the ring is safe; only those on it are hit.
 */
export function ringTiles(
  center: { x: number; y: number }, radius: number, isOpen: (x: number, y: number) => boolean,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
      if (isOpen(center.x + dx, center.y + dy)) out.push({ x: center.x + dx, y: center.y + dy });
    }
  }
  return out;
}
