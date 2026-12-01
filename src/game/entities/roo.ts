// Roo's life (pure rule, no Phaser): a continuous bar, like the bosses', with the same
// weakness and resistance profile as the other characters (see profiles.ts and damage.ts).
//   - Explosions deal damage by element: fire is the weakness, water is the resistance.
//   - Touching an enemy or boss is neutral damage (BASE_HIT), whatever its attribute.
//   - A heart heals one neutral hit (BASE_HIT): the old "+1 vida".
import type { ElementId } from '../../config';
import { BASE_HIT, DamageProfile, damageTo } from './damage';
import { PROFILES } from './profiles';

export const ROO_MAX_HP = PROFILES.roo.maxHp;
export const HEART_HEAL = BASE_HIT;

/** Damage to Roo: by the explosion's element; without an element (contact), neutral. */
export function damageToRoo(element?: ElementId, profile: DamageProfile = PROFILES.roo): number {
  return element ? damageTo(profile, element) : BASE_HIT;
}

/** Life after healing (never above the maximum). */
export function healRoo(hp: number, amount: number = HEART_HEAL, maxHp: number = ROO_MAX_HP): number {
  return Math.min(maxHp, hp + amount);
}

export interface HpBarView { ratio: number }

/** How the bar appears: the fraction of life left (the color comes from hpColor). */
export function hpBarView(hp: number, maxHp: number): HpBarView {
  return { ratio: maxHp > 0 ? Math.min(1, Math.max(0, hp / maxHp)) : 0 };
}

// Life bar color: green at full life, yellow at half, red near zero.
export const HP_GREEN = 0x43a047;
export const HP_YELLOW = 0xfdd835;
export const HP_RED = 0xe53935;

function mixColor(a: number, b: number, t: number): number {
  const ch = (c: number, shift: number): number => (c >> shift) & 0xff;
  const out = (shift: number): number => Math.round(ch(a, shift) + (ch(b, shift) - ch(a, shift)) * t) << shift;
  return out(16) | out(8) | out(0);
}

/** The bar color for a life fraction (0 to 1): green → yellow (down to half) → red. */
export function hpColor(ratio: number): number {
  const r = Math.min(1, Math.max(0, ratio));
  if (r >= 0.5) return mixColor(HP_YELLOW, HP_GREEN, (r - 0.5) / 0.5);
  return mixColor(HP_RED, HP_YELLOW, r / 0.5);
}
