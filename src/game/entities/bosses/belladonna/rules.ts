// Pure boss rules (no Phaser): choice of abilities, targets and explosion areas.
// The visual behavior lives in BelladonnaController.ts. See docs/03-mundo.md.
import { CONFIG, ElementId } from '../../../../config';
import type { BossPhase, Tile } from '../common';
import { random } from '../../../rng';

export type BossSkill = 'fire' | 'rain' | 'blink';

export const BOSS_NAME = 'BELLADONA';

// Texture of the potion she throws, by element.
export const ELEMENT_POTION_TEXTURE: Record<ElementId, string> = {
  fire: 'bomb_normal',
  water: 'bomb_mega',
  earth: 'bomb_pierce',
  air: 'bomb_remote',
};

// Element of each ability (sets the color of the warning and of the explosion).
export const SKILL_ELEMENT: Record<BossSkill, ElementId> = {
  fire: 'fire',
  rain: 'water',
  blink: 'air',
};

export function cooldownFor(phase: BossPhase): number {
  return phase === 1 ? CONFIG.bossCooldownMs : CONFIG.bossFuriousCooldownMs;
}

// Rolls the next ability: never repeats the previous one; rain only exists in phase 2.
export function pickBossSkill(phase: BossPhase, last: BossSkill | null, rng: () => number = random): BossSkill {
  const weights: Array<[BossSkill, number]> = phase === 1
    ? [['fire', 0.65], ['blink', 0.35]]
    : [['fire', 0.4], ['rain', 0.35], ['blink', 0.25]];
  const pool = weights.filter(([s]) => s !== last);
  const total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [skill, w] of pool) {
    roll -= w;
    if (roll < 0) return skill;
  }
  return pool[pool.length - 1][0];
}

// Targets of the drop rain: always the player's tile (to force a move) and others near it.
export function rainTargets(
  player: Tile, count: number, isOpen: (x: number, y: number) => boolean,
  rng: () => number = random, maxDist = 4,
): Tile[] {
  const others: Tile[] = [];
  for (let dy = -maxDist; dy <= maxDist; dy++) {
    for (let dx = -maxDist; dx <= maxDist; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (Math.abs(dx) + Math.abs(dy) > maxDist) continue;
      if (isOpen(player.x + dx, player.y + dy)) others.push({ x: player.x + dx, y: player.y + dy });
    }
  }
  // shuffles with the given seed (Fisher-Yates)
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return [player, ...others.slice(0, Math.max(0, count - 1))];
}

// Where she reappears after the teleport: far from the player, if possible.
export function blinkDestination(player: Tile, candidates: Tile[], minDist: number, rng: () => number = random): Tile | null {
  if (candidates.length === 0) return null;
  const far = candidates.filter(t => Math.abs(t.x - player.x) + Math.abs(t.y - player.y) >= minDist);
  const pool = far.length > 0 ? far : candidates;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}
