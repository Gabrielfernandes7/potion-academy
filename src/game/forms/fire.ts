// Fire Roo (pure): the profile, the Embers, the Blaze and the Flame Light. Transforms with T, holding the fire potion.
//   Stages 4 and 3: resists fire, weak to water. Stages 2 and 1: cooling down, no weakness or resistance.
//   Stage 0: normal Roo. Fire potions +50% at peak. only uses fire potions while transformed.
// Embers: a fire explosion leaves embers; they burn common enemies (bosses are immune), never hurt Roo,
//   last less at each stage, and water puts them out.
// Blaze (X): a 3-tile jet of fire ahead; costs 2 s of the form, 3.5 s cooldown.
// Ember Wave (C): a fire explosion in a 2-tile diamond around Roo (Roo's own tile is not included): hurts whatever
//   is on it and leaves embers on the floor. It is the way out when surrounded. Costs 2 s of the form, 5 s cooldown.
// Flame Light: more vision in the fog (+0.5 tile per stage).
import { PROFILES } from '../entities/profiles';
import { DamageProfile, damageTo } from '../entities/damage';
import { DEFENSE_FIRE } from './defense';
import type { FormDef, FormStage } from './types';

const FULL: DamageProfile = { element: 'fire', maxHp: PROFILES.roo.maxHp, weak: ['water'], resist: ['fire'], immune: [] };
const COOLING: DamageProfile = { element: 'fire', maxHp: PROFILES.roo.maxHp, weak: [], resist: [], immune: [] };

export const FIRE_FORM: FormDef = {
  id: 'fire',
  name: 'Roo Fire',
  element: 'fire',
  profile: (stage: FormStage): DamageProfile => (stage >= 3 ? FULL : stage >= 1 ? COOLING : PROFILES.roo),
  boost: 0.5,
  defense: DEFENSE_FIRE,
  ability: { id: 'flame', name: 'Labareda', short: 'LABAREDA', costMs: 2000, cooldownMs: 3500, range: 3 },
  ability2: { id: 'nova', name: 'Onda de brasas', short: 'ONDA', costMs: 2000, cooldownMs: 5000, range: 2 },
};

/** The Ember Wave tiles: the free ones up to `radius` steps (Manhattan) from `at`, without its own tile. */
export function novaTiles(at: { x: number; y: number }, radius: number, isOpen: (x: number, y: number) => boolean): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d >= 1 && d <= radius && isOpen(at.x + dx, at.y + dy)) out.push({ x: at.x + dx, y: at.y + dy });
    }
  }
  return out;
}

/** Flame Light: extra tiles of vision in the fog, 0.5 per stage (2 at peak). */
export function fireLight(stage: FormStage): number {
  return stage * 0.5;
}

/** How long embers last, by stage (0 = no embers). */
export function emberMs(stage: FormStage): number {
  return stage * 700;
}

export const EMBER_TICK_MS = 800; // interval between burns on the same target

/** Damage of an ember burn on a target (the fire damage from its table, without bonus). */
export function emberDamage(target: DamageProfile): number {
  return damageTo(target, 'fire');
}

/** Blaze jet tiles: ahead of `from`, up to `range` tiles, stopping at the first that is not free. */
export function flameTiles(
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

interface Ember { until: number }

const NONE: Array<{ x: number; y: number; left: number }> = []; // shared empty list: no allocation every frame

/** Embers on the floor: tiles with an expiry. Pure: the caller provides the clock. */
export class EmberField {
  private tiles = new Map<string, Ember>();

  private key = (x: number, y: number): string => `${x},${y}`;

  /** Lights embers on the tiles, with the stage's duration. No effect if the stage leaves no embers. */
  ignite(tiles: ReadonlyArray<{ x: number; y: number }>, now: number, stage: FormStage): void {
    const ms = emberMs(stage);
    if (ms <= 0) return;
    for (const t of tiles) {
      const k = this.key(t.x, t.y);
      const until = now + ms;
      const cur = this.tiles.get(k);
      this.tiles.set(k, { until: cur ? Math.max(cur.until, until) : until });
    }
  }

  /** Water puts out the embers on the tiles it hit. Returns how many it put out. */
  douse(tiles: ReadonlyArray<{ x: number; y: number }>): number {
    let n = 0;
    for (const t of tiles) if (this.tiles.delete(this.key(t.x, t.y))) n++;
    return n;
  }

  /** How many tiles are stored (includes expired ones not yet swept by `active`). */
  get size(): number {
    return this.tiles.size;
  }

  lit(x: number, y: number, now: number): boolean {
    const e = this.tiles.get(this.key(x, y));
    return !!e && e.until > now;
  }

  /** Removes the expired ones and lists the lit ones. */
  active(now: number): Array<{ x: number; y: number; left: number }> {
    if (this.tiles.size === 0) return NONE;
    const out: Array<{ x: number; y: number; left: number }> = [];
    for (const [k, e] of this.tiles) {
      if (e.until <= now) { this.tiles.delete(k); continue; }
      const [x, y] = k.split(',').map(Number);
      out.push({ x, y, left: e.until - now });
    }
    return out;
  }

  clear(): void {
    this.tiles.clear();
  }
}
