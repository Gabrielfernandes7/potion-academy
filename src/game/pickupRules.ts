// Pure rules of floor items (no Phaser, testable). See game/PickupSystem.ts.
import { CONFIG, type BombId } from '../config';
import type { Objective } from './objective';
import type { PickupType } from './rewards';
import { random } from './rng';

// Item that actually spawns from a roll: on the boss stage there is no door, so the gem does not spawn (null).
export function resolveRewardType(rolled: PickupType, hasDoor: boolean): PickupType | null {
  return !hasDoor && rolled === "gem" ? null : rolled;
}

// Item lying on tile (x, y), if any (the first in the list).
export function pickupAt<T extends { gridX: number; gridY: number }>(
  pickups: readonly T[], x: number, y: number,
): T | undefined {
  return pickups.find(p => p.gridX === x && p.gridY === y);
}

// TIME after a clock bonus: never more than twice the stage time.
export function timeAfterBonus(timeLeft: number, bonus: number, stageTime: number): number {
  return Math.min(timeLeft + bonus, stageTime * 2);
}

// Potion a range or flask power-up will strengthen: rolled among the ones Roo already has
// (so the item is never useless and its color says which potion gets the bonus).
export function pickPowerupPotion(owned: readonly BombId[], rng: () => number = random): BombId {
  return owned[Math.min(owned.length - 1, Math.floor(rng() * owned.length))];
}

/** Does the gem open the door? Only on a gems stage, outside the boss, with the door still closed. */
export function doorOpensByGem(o: Objective, gems: number, bossStage: boolean, doorOpen: boolean): boolean {
  return o.type === 'gems' && !bossStage && gems >= CONFIG.gemsForDoor && !doorOpen;
}
