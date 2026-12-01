// Power-ups per potion (pure, testable): range and number of flasks only apply to the potion
// that was selected when collecting. Walking speed stays with the player (global).
import { BOMB_ORDER, CONFIG, type BombId } from '../config';

export interface PotionUpgrade {
  bombsMax: number; // active flasks of this potion at the same time
  fireLevel: number; // extra range of this potion
}

export type Upgrades = Record<BombId, PotionUpgrade>;

export function createUpgrades(): Upgrades {
  const u = {} as Upgrades;
  for (const id of BOMB_ORDER) u[id] = { bombsMax: CONFIG.maxBombs, fireLevel: 0 };
  return u;
}

export function cloneUpgrades(u: Upgrades): Upgrades {
  const c = {} as Upgrades;
  for (const id of BOMB_ORDER) c[id] = { ...u[id] };
  return c;
}

export function addBombSlot(u: Upgrades, id: BombId): void {
  u[id].bombsMax = Math.min(CONFIG.maxBombs + CONFIG.maxBombUp, u[id].bombsMax + 1);
}

export function addFireLevel(u: Upgrades, id: BombId): void {
  u[id].fireLevel = Math.min(CONFIG.maxFireUp, u[id].fireLevel + 1);
}

// Can another flask of this potion be placed? `active` is the list of types of the flasks in play.
export function canPlace(u: Upgrades, id: BombId, active: readonly BombId[]): boolean {
  return active.filter(t => t === id).length < u[id].bombsMax;
}

export function blastRadius(u: Upgrades, id: BombId, baseRadius: number): number {
  return baseRadius + u[id].fireLevel;
}
