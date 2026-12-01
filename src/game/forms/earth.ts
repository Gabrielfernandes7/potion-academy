// Earth Roo (pure): the profile, weight and the Salt Wall. Transforms with T, holding the earth potion.
//   Stages 4 and 3: IMMUNE to earth (evil flowers do not lash Roo), but weak to air. Stages 2 and 1: cooling down,
//   resists earth and no weakness. Stage 0: normal Roo. Earth potions +50% at peak.
// Weight: transformed, Roo walks 20% slower. It is the price of standing firm.
// Salt Wall (X): raises three salt tiles ahead (one in the center, one on each side) for up to 4 s (less in the
//   low stages). Common enemies cannot pass, neither can Roo, and nobody places a potion on it. The ghost
//   passes through (as through any wall). Does not appear on the door, nor where there is a potion, an enemy or Roo.
//   Costs 2 s of the form, 4 s cooldown.
// Root (C): Roo sinks into the ground and sprouts elsewhere, like the Mandrake: the player CHOOSES the tile (aims with the
//   arrows, within 4 steps; C confirms, X cancels), Roo travels underground (passing under
//   walls, crates, potions and enemies) for 0.7 s, invulnerable, and sprouts there. On sprouting, the earth cracks on the surrounding tiles and hurts whatever is on them. Costs 2 s of the form,
//   5 s cooldown. Only sprouts on free floor (no potion, enemy, boss, salt wall or closed door).
import { PROFILES } from '../entities/profiles';
import type { DamageProfile } from '../entities/damage';
import { DEFENSE_EARTH } from './defense';
import type { FormDef, FormStage } from './types';

const FULL: DamageProfile = { element: 'earth', maxHp: PROFILES.roo.maxHp, weak: ['air'], resist: [], immune: ['earth'] };
const COOLING: DamageProfile = { element: 'earth', maxHp: PROFILES.roo.maxHp, weak: [], resist: ['earth'], immune: [] };

export const EARTH_FORM: FormDef = {
  id: 'earth',
  name: 'Roo Terra',
  element: 'earth',
  profile: (stage: FormStage): DamageProfile => (stage >= 3 ? FULL : stage >= 1 ? COOLING : PROFILES.roo),
  boost: 0.5,
  defense: DEFENSE_EARTH,
  ability: { id: 'salt', name: 'Muro de sal', short: 'MURO', costMs: 2000, cooldownMs: 4000, range: 1 },
  ability2: { id: 'root', name: 'Raiz', short: 'RAIZ', costMs: 2000, cooldownMs: 5000, range: 4 },
};

export const ROOT_MS = 700; // time underground (Roo cannot be hurt or move)

/**
 * Where Roo sprouts: the farthest free tile on the line ahead (up to `range` tiles). The path is under the
 * ground, so only the arrival tile matters. Returns null if none works.
 */
export function rootTarget(
  from: { x: number; y: number }, dir: { x: number; y: number }, range: number,
  landable: (x: number, y: number) => boolean,
): { x: number; y: number } | null {
  if (dir.x === 0 && dir.y === 0) return null;
  for (let i = range; i >= 1; i--) {
    const x = from.x + dir.x * i;
    const y = from.y + dir.y * i;
    if (landable(x, y)) return { x, y };
  }
  return null;
}

/** All tiles where Roo can sprout: up to `range` steps (Manhattan) from Roo, and free. */
export function rootCandidates(
  from: { x: number; y: number }, range: number, landable: (x: number, y: number) => boolean,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let dy = -range; dy <= range; dy++) {
    for (let dx = -range; dx <= range; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d >= 1 && d <= range && landable(from.x + dx, from.y + dy)) out.push({ x: from.x + dx, y: from.y + dy });
    }
  }
  return out;
}

/** Moves the aim cursor one step; does not leave Roo's reach (Manhattan) or the grid. */
export function aimMove(
  cursor: { x: number; y: number }, step: { x: number; y: number }, from: { x: number; y: number }, range: number,
  inGrid: (x: number, y: number) => boolean,
): { x: number; y: number } {
  const x = cursor.x + step.x;
  const y = cursor.y + step.y;
  if (!inGrid(x, y) || Math.abs(x - from.x) + Math.abs(y - from.y) > range) return cursor;
  return { x, y };
}

/** The tiles that crack when Roo sprouts: the four free neighbours (Roo's own tile is not included). */
export function rootBurstTiles(at: { x: number; y: number }, isOpen: (x: number, y: number) => boolean): Array<{ x: number; y: number }> {
  return [[0, -1], [0, 1], [-1, 0], [1, 0]]
    .map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy }))
    .filter(t => isOpen(t.x, t.y));
}


/** Earth's weight: how much longer the step takes (1.2 = 20% slower). Without a form, 1. */
export function earthWalkFactor(stage: FormStage): number {
  return stage > 0 ? 1.2 : 1;
}

/** How long the salt wall lasts, by stage (4 s at peak; 0 = no wall). */
export function saltWallMs(stage: FormStage): number {
  return stage <= 0 ? 0 : 1000 + 750 * stage;
}

/**
 * The wall's tiles: the tile ahead of `from` and the two beside it (a 3-tile wall, from side to side of the
 * corridor). Only free ones are included; if the center one is not free, there is no wall.
 */
export function saltWallTiles(
  from: { x: number; y: number }, dir: { x: number; y: number },
  isOpen: (x: number, y: number) => boolean,
): Array<{ x: number; y: number }> {
  if (dir.x === 0 && dir.y === 0) return [];
  const cx = from.x + dir.x;
  const cy = from.y + dir.y;
  if (!isOpen(cx, cy)) return [];
  const out = [{ x: cx, y: cy }];
  const px = -dir.y;
  const py = dir.x;
  for (const k of [-1, 1]) if (isOpen(cx + px * k, cy + py * k)) out.push({ x: cx + px * k, y: cy + py * k });
  return out;
}

const NONE: Array<{ x: number; y: number; left: number }> = []; // lista vazia compartilhada

/** The salt walls on the floor: tiles with an expiry. Pure: the caller provides the clock. */
export class SaltWallField {
  private tiles = new Map<string, number>();

  private key = (x: number, y: number): string => `${x},${y}`;

  /** Raises the wall on the tiles, with the stage's duration. No effect if the stage gives no wall. */
  raise(tiles: ReadonlyArray<{ x: number; y: number }>, now: number, stage: FormStage): void {
    const ms = saltWallMs(stage);
    if (ms <= 0) return;
    for (const t of tiles) this.tiles.set(this.key(t.x, t.y), now + ms);
  }

  /** Brings down the wall on the given tiles (the salt defense is undone). */
  remove(tiles: ReadonlyArray<{ x: number; y: number }>): void {
    for (const t of tiles) this.tiles.delete(this.key(t.x, t.y));
  }

  get size(): number {
    return this.tiles.size;
  }

  has(x: number, y: number, now: number): boolean {
    const until = this.tiles.get(this.key(x, y));
    return until !== undefined && until > now;
  }

  /** Removes the expired ones and lists those still standing. */
  active(now: number): Array<{ x: number; y: number; left: number }> {
    if (this.tiles.size === 0) return NONE;
    const out: Array<{ x: number; y: number; left: number }> = [];
    for (const [k, until] of this.tiles) {
      if (until <= now) { this.tiles.delete(k); continue; }
      const [x, y] = k.split(',').map(Number);
      out.push({ x, y, left: until - now });
    }
    return out;
  }

  clear(): void {
    this.tiles.clear();
  }
}
