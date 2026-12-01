// Air Roo (pure): the profile, lightness, the view from above, the Gust and the Wind Leap. Transforms with T, holding the air potion.
//   Stages 4 and 3: resists air, weak to earth. Stages 2 and 1: cooling down, no weakness or resistance.
//   Stage 0: normal Roo. Air potions +50% at peak.
// Lightness: transformed, Roo walks 20% faster (the opposite of Earth's weight). The price is the weakness to earth.
// The view from above: the fog hides nothing from the transformed Roo.
// Gust (X): a 4-tile wind in a line pushes common enemies forward (2 tiles at peak, 1 in the
//   low stages) and also potions on the floor, which slide and can be pushed against a target. Stuns whoever was pushed.
//   Flowers (rooted to the ground) and bosses do not move. Puts out embers. Costs 2 s of the form, 3.5 s cooldown.
// Wind Leap (C): a jump of up to 3 tiles ahead, over enemies, potions and salt walls, invulnerable
//   while it lasts (0.25 s). Does not cross walls or crates: stops at the last free tile before them. Costs 1.5 s of the
//   form, 2.5 s cooldown. It is the dodge: gets Roo out of an explosion warning or a boxed-in corridor.
import { PROFILES } from '../entities/profiles';
import type { DamageProfile } from '../entities/damage';
import { DEFENSE_AIR } from './defense';
import type { FormDef, FormStage } from './types';

const FULL: DamageProfile = { element: 'air', maxHp: PROFILES.roo.maxHp, weak: ['earth'], resist: ['air'], immune: [] };
const COOLING: DamageProfile = { element: 'air', maxHp: PROFILES.roo.maxHp, weak: [], resist: [], immune: [] };

export const AIR_FORM: FormDef = {
  id: 'air',
  name: 'Roo Ar',
  element: 'air',
  profile: (stage: FormStage): DamageProfile => (stage >= 3 ? FULL : stage >= 1 ? COOLING : PROFILES.roo),
  boost: 0.5,
  defense: DEFENSE_AIR,
  ability: { id: 'gust', name: 'Sopro', short: 'SOPRO', costMs: 2000, cooldownMs: 3500, range: 4 },
  ability2: { id: 'leap', name: 'Salto de vento', short: 'SALTO', costMs: 1500, cooldownMs: 2500, range: 3 },
};

/** Air's lightness: the step takes 20% less (0.8). Without a form, 1. */
export function airWalkFactor(stage: FormStage): number {
  return stage > 0 ? 0.8 : 1;
}

export const LEAP_MS = 250; // jump duration (Roo is invulnerable)

/** How long the Gust stuns the pushed enemy, by stage (0 = no stun). */
export function gustStunMs(stage: FormStage): number {
  return stage <= 0 ? 0 : stage >= 3 ? 1400 : 700;
}

/**
 * Where the jump ends: the farthest free tile on the line (up to `range`). The wind passes over enemies,
 * potions and salt walls (`canFly`), but stops at the first tile that does not let it through (wall, crate, edge).
 * Returns null if there is nowhere to land.
 */
export function leapTarget(
  from: { x: number; y: number }, dir: { x: number; y: number }, range: number,
  canFly: (x: number, y: number) => boolean, landable: (x: number, y: number) => boolean,
): { x: number; y: number } | null {
  if (dir.x === 0 && dir.y === 0) return null;
  let best: { x: number; y: number } | null = null;
  for (let i = 1; i <= range; i++) {
    const x = from.x + dir.x * i;
    const y = from.y + dir.y * i;
    if (!canFly(x, y)) break;
    if (landable(x, y)) best = { x, y };
  }
  return best;
}

/** The fog does not hide Roo while the form lasts (any stage above 0). */
export function airSeesThroughFog(stage: FormStage): boolean {
  return stage > 0;
}

/** Fog vision of the air form: big enough to cover the whole grid. */
export const AIR_SIGHT_RADIUS = 40;

/** How many tiles the Gust pushes each enemy: 2 at peak, 1 in the low stages. */
export function gustPush(stage: FormStage): number {
  return stage <= 0 ? 0 : stage >= 3 ? 2 : 1;
}

/** The tiles of the wind's line: ahead of `from`, up to `range`, stopping at the first that is not free. */
export function gustTiles(
  from: { x: number; y: number }, dir: { x: number; y: number }, range: number,
  isOpen: (x: number, y: number) => boolean,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  if (dir.x === 0 && dir.y === 0) return out;
  for (let i = 1; i <= range; i++) {
    const x = from.x + dir.x * i;
    const y = from.y + dir.y * i;
    if (!isOpen(x, y)) break;
    out.push({ x, y });
  }
  return out;
}

/** Where the enemy stops after the gust: moves up to `steps` tiles in the direction, stopping before the first occupied one. */
export function gustTarget(
  from: { x: number; y: number }, dir: { x: number; y: number }, steps: number,
  canEnter: (x: number, y: number) => boolean,
): { x: number; y: number } {
  let x = from.x;
  let y = from.y;
  for (let i = 0; i < steps; i++) {
    if (!canEnter(x + dir.x, y + dir.y)) break;
    x += dir.x;
    y += dir.y;
  }
  return { x, y };
}
