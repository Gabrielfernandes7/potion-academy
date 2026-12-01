// Water Roo (pure): the profile and the Soap Bubble. Transforms with T, holding the water potion.
//   Stages 4 and 3: IMMUNE to water (but still weak to fire). Stages 2 and 1: cooling down, resists water and no
//   weakness. Stage 0: normal Roo. Water potions +50% at peak. Only uses water potions while transformed.
// Puddle (C): water spreads over a 3x3 area, two tiles ahead, for up to 4 s (less while cooling down). Whoever steps on it walks
//   at less than half speed, embers go out and fire potions that land on it dissolve into steam. Costs
//   2 s of the form, 5 s cooldown.
// Soap Bubble (X): Roo blows a bubble that floats slowly up to 4 tiles ahead. If it reaches a common
//   enemy, it traps it inside: it does not walk, hurt or lash until the bubble pops (longer
//   in the high stages). Bosses are immune (the bubble just pops). Costs 2 s of the form, 3.5 s cooldown. Roo was born
//   from a bubble: it is Roo's most personal ability.
import { PROFILES } from '../entities/profiles';
import type { DamageProfile } from '../entities/damage';
import { DEFENSE_WATER } from './defense';
import type { FormDef, FormStage } from './types';

const FULL: DamageProfile = { element: 'water', maxHp: PROFILES.roo.maxHp, weak: ['fire'], resist: [], immune: ['water'] };
const COOLING: DamageProfile = { element: 'water', maxHp: PROFILES.roo.maxHp, weak: [], resist: ['water'], immune: [] };

export const WATER_FORM: FormDef = {
  id: 'water',
  name: 'Roo Água',
  element: 'water',
  profile: (stage: FormStage): DamageProfile => (stage >= 3 ? FULL : stage >= 1 ? COOLING : PROFILES.roo),
  boost: 0.5,
  defense: DEFENSE_WATER,
  ability: { id: 'bubble', name: 'Bolha de sabão', short: 'BOLHA', costMs: 2000, cooldownMs: 3500, range: 4 },
  ability2: { id: 'puddle', name: 'Poça', short: 'POÇA', costMs: 2000, cooldownMs: 5000, range: 2 },
};

/** How long the puddle lasts, by stage (4 s at peak; 0 = no puddle). */
export function puddleMs(stage: FormStage): number {
  return stage <= 0 ? 0 : 1000 + 750 * stage;
}

/** How much of the normal time the enemy lives inside the puddle (0.4 = much slower). */
export const PUDDLE_SLOW = 0.4;

/**
 * The puddle's tiles: 3x3 with the center `range` tiles ahead of Roo (if the center is not free, one tile before; if none,
 * nothing). Only free tiles are included.
 */
export function puddleTiles(
  from: { x: number; y: number }, dir: { x: number; y: number }, range: number,
  isOpen: (x: number, y: number) => boolean,
): Array<{ x: number; y: number }> {
  if (dir.x === 0 && dir.y === 0) return [];
  let center: { x: number; y: number } | null = null;
  for (let i = range; i >= 1; i--) {
    const c = { x: from.x + dir.x * i, y: from.y + dir.y * i };
    if (isOpen(c.x, c.y)) { center = c; break; }
  }
  if (!center) return [];
  const out: Array<{ x: number; y: number }> = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isOpen(center.x + dx, center.y + dy)) out.push({ x: center.x + dx, y: center.y + dy });
  return out;
}

const NONE: Array<{ x: number; y: number; left: number }> = []; // lista vazia compartilhada

/** The puddles on the floor: tiles with an expiry. Pure: the caller provides the clock. */
export class PuddleField {
  private tiles = new Map<string, number>();

  private key = (x: number, y: number): string => `${x},${y}`;

  spread(tiles: ReadonlyArray<{ x: number; y: number }>, now: number, stage: FormStage): void {
    const ms = puddleMs(stage);
    if (ms <= 0) return;
    for (const t of tiles) this.tiles.set(this.key(t.x, t.y), now + ms);
  }

  get size(): number {
    return this.tiles.size;
  }

  has(x: number, y: number, now: number): boolean {
    const until = this.tiles.get(this.key(x, y));
    return until !== undefined && until > now;
  }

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

// The soap bubble's iridescence: the ring color changes with angle and time, the way a soap film
// reflects light (pink, yellow, cyan, violet, green). Used in the thrown bubble, in the one that traps the enemy and
// in those orbiting Water Roo (textures/rooWater.ts).
export const IRIDESCENT: readonly number[] = [0xffa8e0, 0xfff1a0, 0x9ff0ff, 0xc9b0ff, 0xa8ffd0];

/** The iridescent color of ring segment `index`, shifted by `shift` (which moves with time). Accepts negatives. */
export function iridescent(index: number, shift = 0): number {
  const n = IRIDESCENT.length;
  return IRIDESCENT[(((Math.floor(index) + Math.floor(shift)) % n) + n) % n];
}

export const BUBBLE_STEP_MS = 330; // time for the bubble to move one tile

/** How long the bubble holds an enemy, by stage (stronger at peak). */
export function trapMs(stage: FormStage): number {
  return stage <= 0 ? 0 : 1000 + 750 * stage;
}

/** The bubble's path: the tiles ahead of `from`, up to `range`, stopping before a wall or crate. */
export function bubblePath(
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

/**
 * Moves the bubble along the path: which tile it is on after `elapsedMs`, and whether it has reached the end.
 * Index 0 = the first tile ahead of Roo.
 */
export function bubbleAt(pathLength: number, elapsedMs: number): { index: number; done: boolean } {
  if (pathLength <= 0) return { index: 0, done: true };
  const index = Math.floor(elapsedMs / BUBBLE_STEP_MS);
  return index >= pathLength ? { index: pathLength - 1, done: true } : { index, done: false };
}
