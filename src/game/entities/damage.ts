// Damage by element (pure rule, no Phaser): each character has a main attribute, a
// life bar, weaknesses, resistances and immunities. Every Roo potion deals the same base damage;
// what changes is the multiplier of the character hit. See docs/10-equilibrio.md.
import type { ElementId } from '../../config';

export interface DamageProfile {
  element: ElementId;   // atributo principal
  maxHp: number;        // life bar points
  weak: ElementId[];    // fraqueza: dano maior
  resist: ElementId[];  // resistance: less damage
  immune: ElementId[];  // imune: nenhum dano
}

export const BASE_HIT = 4;
export const MULT = { weak: 1.5, neutral: 1, resist: 0.5, immune: 0 } as const;

export function multiplierFor(profile: DamageProfile, element: ElementId): number {
  if (profile.immune.includes(element)) return MULT.immune;
  if (profile.weak.includes(element)) return MULT.weak;
  if (profile.resist.includes(element)) return MULT.resist;
  return MULT.neutral;
}

// Damage in hit points: never less than 1, unless immune (0).
export function damageTo(profile: DamageProfile, element: ElementId): number {
  const m = multiplierFor(profile, element);
  return m === 0 ? 0 : Math.max(1, Math.round(BASE_HIT * m));
}

// How many hits of the element are needed to bring life to zero (Infinity if immune).
export function hitsToKill(profile: DamageProfile, element: ElementId): number {
  const d = damageTo(profile, element);
  return d === 0 ? Infinity : Math.ceil(profile.maxHp / d);
}
