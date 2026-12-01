// Pure rules of the Mercury Chimera (no Phaser): damage by element, choice of abilities and areas.
// The visual behavior lives in ChimeraController.ts. See docs/03-mundo.md and docs/06-decisoes.md.
import { ElementId } from '../../../../config';
import { damageTo } from '../../damage';
import { PROFILES } from '../../profiles';
import type { BossPhase, Tile } from '../common';
import { random } from '../../../rng';

export const CHIMERA_NAME = 'QUIMERA';
export const CHIMERA_HP = PROFILES.chimera.maxHp;

// Mercury: water runs off (immune); earth pins it (weakness); fire and air hurt normally.
// The table lives in game/entities/damage.ts, from the profile in profiles.ts.
export const CHIMERA_DAMAGE: Record<ElementId, number> = {
  fire: damageTo(PROFILES.chimera, 'fire'),
  air: damageTo(PROFILES.chimera, 'air'),
  earth: damageTo(PROFILES.chimera, 'earth'),
  water: damageTo(PROFILES.chimera, 'water'),
};

export type ChimeraSkill = 'spit' | 'drops' | 'slide' | 'wave';

export function chimeraCooldown(phase: BossPhase): number {
  return phase === 1 ? 3500 : 2500;
}

// Rolls the next ability: never repeats the previous one. The Wave only exists in phase 2.
export function pickChimeraSkill(
  phase: BossPhase, last: ChimeraSkill | null, rng: () => number = random,
): ChimeraSkill {
  const weights: Array<[ChimeraSkill, number]> = phase === 1
    ? [['spit', 0.4], ['drops', 0.35], ['slide', 0.25]]
    : [['spit', 0.25], ['drops', 0.25], ['slide', 0.2], ['wave', 0.3]];
  const pool = weights.filter(([s]) => s !== last);
  const total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [skill, w] of pool) {
    roll -= w;
    if (roll < 0) return skill;
  }
  return pool[pool.length - 1][0];
}

// Spit: the silver jet leaves the Chimera and passes through the player's tile in a straight line (even
// diagonally), and continues until it hits a wall or a crate. Without the spitter's own tile.
export function spitTiles(
  from: Tile, to: Tile, isOpen: (x: number, y: number) => boolean, maxLen = 40,
): Tile[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  if (steps === 0) return [];
  const tiles: Tile[] = [];
  for (let r = 1; r <= maxLen; r++) {
    const x = Math.round(from.x + (dx / steps) * r);
    const y = Math.round(from.y + (dy / steps) * r);
    if (!isOpen(x, y)) break;
    if (!tiles.some(t => t.x === x && t.y === y)) tiles.push({ x, y });
  }
  return tiles;
}

// Slide: where it resurfaces, near the player (from `minDist` to `maxDist` steps), never on the player's tile.
export function slideDestination(
  player: Tile, isOpen: (x: number, y: number) => boolean,
  rng: () => number = random, minDist = 2, maxDist = 4,
): Tile | null {
  const pool: Tile[] = [];
  for (let dy = -maxDist; dy <= maxDist; dy++) {
    for (let dx = -maxDist; dx <= maxDist; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < minDist || d > maxDist) continue;
      if (isOpen(player.x + dx, player.y + dy)) pool.push({ x: player.x + dx, y: player.y + dy });
    }
  }
  if (pool.length === 0) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

// Wave: bands of `width` columns, sweeping the field left to right (or the reverse).
// Row `gapY` stays dry in every band: it is the safe path. Only free tiles are included.
export function waveBands(
  cols: number, rows: number, fromLeft: boolean, gapY: number,
  isOpen: (x: number, y: number) => boolean, width = 2,
): Tile[][] {
  const xs: number[] = [];
  for (let x = 1; x < cols - 1; x++) xs.push(x);
  if (!fromLeft) xs.reverse();
  const bands: Tile[][] = [];
  for (let i = 0; i < xs.length; i += width) {
    const band: Tile[] = [];
    for (const x of xs.slice(i, i + width)) {
      for (let y = 1; y < rows - 1; y++) if (y !== gapY && isOpen(x, y)) band.push({ x, y });
    }
    bands.push(band);
  }
  return bands;
}

// Minimum steps (walking over free tiles) from tile `from` to each tile reachable within `maxSteps`.
export function stepsFrom(
  from: Tile, isOpen: (x: number, y: number) => boolean, maxSteps: number,
): Map<string, number> {
  const dist = new Map<string, number>([[`${from.x},${from.y}`, 0]]);
  let frontier: Tile[] = [from];
  for (let step = 1; step <= maxSteps; step++) {
    const next: Tile[] = [];
    for (const t of frontier) {
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
        const x = t.x + dx;
        const y = t.y + dy;
        const key = `${x},${y}`;
        if (dist.has(key) || !isOpen(x, y)) continue;
        dist.set(key, step);
        next.push({ x, y });
      }
    }
    frontier = next;
  }
  return dist;
}

// The Wave's dry row: a row (not the player's) with a free tile the player reaches within
// `maxSteps` steps; the closest wins (ties rolled). So escape is always possible and Roo
// has to move. If no row works (the player is boxed in by crates), the player's row stays dry.
export function waveGapRow(
  player: Tile, rows: number, isOpen: (x: number, y: number) => boolean,
  rng: () => number = random, maxSteps = 4,
): number {
  const reach = stepsFrom(player, isOpen, maxSteps);
  const best = new Map<number, number>(); // row -> shortest distance to one of its free tiles
  for (const [key, d] of reach) {
    const y = Number(key.split(',')[1]);
    if (y === player.y || y < 1 || y > rows - 2) continue;
    if (!best.has(y) || d < best.get(y)!) best.set(y, d);
  }
  if (best.size === 0) return player.y;
  const min = Math.min(...best.values());
  const rowsAtMin = [...best.entries()].filter(([, d]) => d === min).map(([y]) => y).sort((a, b) => a - b);
  return rowsAtMin[Math.min(rowsAtMin.length - 1, Math.floor(rng() * rowsAtMin.length))];
}
