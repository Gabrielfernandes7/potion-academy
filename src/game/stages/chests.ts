// Chest tables: the chest holds one item (heart or power-up). The further the stage, the more
// power-ups, but the heart is still the most common. Rule: the chances add up to 1.
import type { ChestOdd } from './types';

export const CHEST_COMMON: ReadonlyArray<ChestOdd> = [
  { chance: 0.60, prize: 'heart' }, { chance: 0.25, prize: 'time_up' }, { chance: 0.15, prize: 'bomb_up' },
];
export const CHEST_RICH: ReadonlyArray<ChestOdd> = [
  { chance: 0.35, prize: 'heart' }, { chance: 0.25, prize: 'bomb_up' }, { chance: 0.20, prize: 'fire_up' }, { chance: 0.20, prize: 'time_up' },
];
