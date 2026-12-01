// Pure rules of the Mandrake (no Phaser): damage by element, choice of abilities and areas. The lines live in lines.ts.
// The visual behavior lives in MandrakeController.ts. See docs/03-mundo.md and docs/06-decisoes.md.
import { ElementId } from '../../../../config';
import { damageTo } from '../../damage';
import type { BossPhase, Tile } from '../common';
import { PROFILES } from '../../profiles';
import { random } from '../../../rng';

export const MANDRAKE_NAME = 'MANDRÁGORA';
export const MANDRAKE_HP = PROFILES.mandrake.maxHp;

// Earth and water are her power: she resists both (a plant that drowns or is buried too deep also
// suffers, so they are neither immunities nor heals). Fire is the weakness. The table lives in game/entities/damage.ts.
export const MANDRAKE_DAMAGE: Record<ElementId, number> = {
  fire: damageTo(PROFILES.mandrake, 'fire'),
  air: damageTo(PROFILES.mandrake, 'air'),
  earth: damageTo(PROFILES.mandrake, 'earth'),
  water: damageTo(PROFILES.mandrake, 'water'),
};

export type MandrakeSkill = 'roots' | 'tide' | 'burrow' | 'shriek' | 'sprouts';

export function mandrakeCooldown(phase: BossPhase): number {
  return phase === 1 ? 3600 : 2600;
}

// Rolls the next ability: never repeats the previous one. Shriek and Sprouts only in phase 2; Sprouts
// only if another flower still fits (`canSprout`).
export function pickMandrakeSkill(
  phase: BossPhase, last: MandrakeSkill | null, canSprout: boolean, rng: () => number = random,
): MandrakeSkill {
  const weights: Array<[MandrakeSkill, number]> = phase === 1
    ? [['roots', 0.4], ['tide', 0.3], ['burrow', 0.3]]
    : [['roots', 0.2], ['tide', 0.2], ['burrow', 0.2], ['shriek', 0.25], ['sprouts', 0.15]];
  const pool = weights.filter(([s]) => s !== last && (s !== 'sprouts' || canSprout));
  const total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [skill, w] of pool) {
    roll -= w;
    if (roll < 0) return skill;
  }
  return pool[pool.length - 1][0];
}

// Roots: the row (or column) of free tiles passing through the player, until it hits a wall.
export function lineTiles(cx: number, cy: number, horizontal: boolean, isOpen: (x: number, y: number) => boolean): Tile[] {
  const tiles: Tile[] = [{ x: cx, y: cy }];
  for (const s of [-1, 1]) {
    for (let r = 1; r < 40; r++) {
      const x = horizontal ? cx + s * r : cx;
      const y = horizontal ? cy : cy + s * r;
      if (!isOpen(x, y)) break;
      tiles.push({ x, y });
    }
  }
  return tiles;
}

// Tide: the ring of tiles `d` steps (Manhattan distance) from the Mandrake. `gapAxis` leaves one
// band without water (the vertical or horizontal one passing through her): it is the safe path.
export function ringTiles(
  center: Tile, d: number, isOpen: (x: number, y: number) => boolean, gapAxis: 'vertical' | 'horizontal',
): Tile[] {
  const tiles: Tile[] = [];
  for (let dx = -d; dx <= d; dx++) {
    const dy = d - Math.abs(dx);
    for (const sy of dy === 0 ? [0] : [-1, 1]) {
      const x = center.x + dx;
      const y = center.y + dy * sy;
      const onGap = gapAxis === 'vertical' ? dx === 0 : y === center.y;
      if (!onGap && isOpen(x, y)) tiles.push({ x, y });
    }
  }
  return tiles;
}

// Shriek: almost the whole map is dangerous. `safeCount` safe tiles stay in view, within the
// player's reach (up to `reach` steps), but never the tile the player is on now: the player must move.
export function shriekPlan(
  open: Tile[], player: Tile, safeCount: number, rng: () => number = random, reach = 3,
): { danger: Tile[]; safe: Tile[] } {
  const dist = (t: Tile): number => Math.abs(t.x - player.x) + Math.abs(t.y - player.y);
  let pool = open.filter(t => dist(t) >= 1 && dist(t) <= reach);
  if (pool.length === 0) pool = open.filter(t => dist(t) >= 1).sort((a, b) => dist(a) - dist(b)).slice(0, safeCount);
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const safe = shuffled.slice(0, safeCount);
  const isSafe = (t: Tile): boolean => safe.some(s => s.x === t.x && s.y === t.y);
  return { danger: open.filter(t => !isSafe(t)), safe };
}
