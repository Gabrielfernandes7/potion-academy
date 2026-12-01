import { BOMB_TYPES, ELEMENTS, type BombId } from '../config';
import { POWERUP_COLORS } from '../textures/entities';
import type { ChestOdd } from './stages/types';
import { random } from './rng';

// Drop table: what comes out when a block is destroyed.
// Probabilidades acumuladas: roll < limite => tipo.

export type PickupType =
  | 'gem'
  | 'chest'
  | 'heart'
  | 'bomb_up'
  | 'fire_up'
  | 'speed_up'
  | 'time_up';

// No coins: the 45% slice is an empty block (null).
const REWARD_TABLE: ReadonlyArray<readonly [number, PickupType | null]> = [
  [0.45, null],
  [0.60, 'gem'],
  [0.70, 'chest'],
  [0.75, 'heart'],
  [0.85, 'bomb_up'],
  [0.93, 'fire_up'],
  [0.98, 'speed_up'],
  [1.00, 'time_up'],
];

// Soft glow behind the items that deserve attention: power-ups and gems (the gem opens the door).
export const PICKUP_HALO: Partial<Record<PickupType, number>> = {
  gem: 0x4dd0e1,
  speed_up: POWERUP_COLORS.speed_up,
  time_up: POWERUP_COLORS.time_up,
};

export const PICKUP_TEXTURE: Record<PickupType, string> = {
  gem: 'pickup_gem',
  chest: 'pickup_chest',
  heart: 'pickup_heart',
  bomb_up: 'pickup_flask_fire', // the real one depends on the potion: pickupTexture()
  fire_up: 'pickup_radius_fire',
  speed_up: 'pickup_speed_up',
  time_up: 'pickup_time_up',
};

// +flask and +range apply to a specific potion, which the item carries (see pickupRules.pickPowerupPotion).
export function isPotionPowerup(type: PickupType): boolean {
  return type === 'bomb_up' || type === 'fire_up';
}

export function pickupTexture(type: PickupType, potion?: BombId): string {
  if (potion && isPotionPowerup(type)) {
    return `${type === 'bomb_up' ? 'pickup_flask' : 'pickup_radius'}_${BOMB_TYPES[potion].element}`;
  }
  return PICKUP_TEXTURE[type];
}

export function pickupHalo(type: PickupType, potion?: BombId): number | undefined {
  if (potion && isPotionPowerup(type)) return ELEMENTS[BOMB_TYPES[potion].element].color;
  return PICKUP_HALO[type];
}

export function rollReward(roll: number = random()): PickupType | null {
  for (const [limit, type] of REWARD_TABLE) {
    if (roll < limit) return type;
  }
  return 'time_up';
}

// Which item the chest holds, rolled from the stage's table (roll in [0, 1)).
export function rollChestPrize(table: ReadonlyArray<ChestOdd>, roll: number = random()): PickupType {
  let acc = 0;
  for (const odd of table) {
    acc += odd.chance;
    if (roll < acc) return odd.prize;
  }
  return table[table.length - 1].prize;
}
