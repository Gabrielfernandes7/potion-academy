// Pure rules of the Green Lion (no Phaser): damage by element, choice of abilities and areas. The lines
// live in lines.ts and the visual behavior in LionController.ts. See docs/03-mundo.md and docs/06-decisoes.md.
//
// The Green Lion is alchemy's universal solvent: it dissolves everything, even gold (the sun). In manuscripts it
// appears devouring the sun. Earth (salt) is immune; air (the quintessence) is the weakness.
import { ElementId } from '../../../../config';
import { damageTo } from '../../damage';
import { PROFILES } from '../../profiles';
import type { BossPhase } from '../common';
import { random } from '../../../rng';

export const LION_NAME = 'LEÃO VERDE';
export const LION_HP = PROFILES.lion.maxHp;

export const LION_DAMAGE: Record<ElementId, number> = {
  fire: damageTo(PROFILES.lion, 'fire'),
  air: damageTo(PROFILES.lion, 'air'),
  earth: damageTo(PROFILES.lion, 'earth'),
  water: damageTo(PROFILES.lion, 'water'),
};

export type LionSkill = 'pounce' | 'dissolve' | 'roar';

export function lionCooldown(phase: BossPhase): number {
  return phase === 1 ? 3600 : 2500;
}

// After the Pounce it is exposed: extra damage for a while (the time to attack).
export const LION_EXPOSED_MS = 2200;
export const LION_EXPOSED_BONUS = 2;

// Rolls the next ability: never repeats the previous one; the Roar only exists in phase 2.
export function pickLionSkill(
  phase: BossPhase, last: LionSkill | null, rng: () => number = random,
): LionSkill {
  const weights: Array<[LionSkill, number]> = phase === 1
    ? [['pounce', 0.5], ['dissolve', 0.5]]
    : [['pounce', 0.3], ['dissolve', 0.35], ['roar', 0.35]];
  const pool = weights.filter(([s]) => s !== last);
  const total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [skill, w] of pool) {
    roll -= w;
    if (roll < 0) return skill;
  }
  return pool[pool.length - 1][0];
}

// Dissolve: the acid runs along the row (or, furious, also the column) of the player's tile, up to the wall.
// Any Roo potion on the line dissolves. Returns the tiles, without repeats.
export function dissolveTiles(
  target: { x: number; y: number }, horizontal: boolean, both: boolean,
  isOpen: (x: number, y: number) => boolean,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [{ x: target.x, y: target.y }];
  const seen = new Set<string>([`${target.x},${target.y}`]);
  const axes = both ? [true, false] : [horizontal];
  for (const h of axes) {
    for (const s of [-1, 1]) {
      for (let r = 1; r < 40; r++) {
        const x = h ? target.x + s * r : target.x;
        const y = h ? target.y : target.y + s * r;
        if (!isOpen(x, y)) break;
        const k = `${x},${y}`;
        if (!seen.has(k)) { seen.add(k); out.push({ x, y }); }
      }
    }
  }
  return out;
}
