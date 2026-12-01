import { PROFILES } from './game/entities/profiles';
// Game balance and configuration constants.
// Tweak values here; the rest of the code reads from here.

export const CONFIG = {
  cols: 15,
  rows: 13,
  tile: 40,
  maxHp: PROFILES.roo.maxHp, // 24 hit points (continuous bar; game/entities/roo.ts)
  invulnTime: 1500,
  gemsForDoor: 3,
  maxBombs: 2,
  maxBombUp: 3,
  maxFireUp: 3,
  maxSpeedUp: 2,
  timeUpBonus: 15000,
  overtimeDamageInterval: 1200,
  baseMoveDuration: 260, // ms per tile without power-ups; each speed shortens it by 12% (+1 ~232 ms, +2 ~210 ms; game/movement.ts)
  sleepAfterMs: 5000,   // idle without input for this long => falls asleep
  zzzIntervalMs: 1400,  // interval between the floating 'z's
  hudHeight: 56,        // HUD strip above the grid, in canvas px

  // ---- o chefe (Belladona) ----
  bossHp: PROFILES.belladonna.maxHp, // 20: 4 fire/air hits or 10 water/earth hits (game/entities/damage.ts)
  bossMoveInterval: 1100,
  bossHitInvuln: 1400,        // boss protection after taking a hit
  bossFirstCastMs: 2600,      // how long she waits before the first ability
  bossCooldownMs: 3400,       // interval between abilities (life above 50%)
  bossFuriousCooldownMs: 2300, // interval once life drops to 50% or less
  bossTelegraphMs: 1200,      // warning on the floor before the potion falls
  bossRainDrops: 4,
  bossBlinkHideMs: 700,
  stageClearHeal: 0,          // life recovered when moving from one stage to the next

  // ---- evil flower (garden) ----
  flowerLashCycleMs: 3200,    // interval between thorn lashes
  flowerWarnMs: 800,          // warning on the floor before each lash
};

// Internal canvas size: grid + HUD strip.
export const CANVAS = {
  width: CONFIG.cols * CONFIG.tile,
  height: CONFIG.rows * CONFIG.tile + CONFIG.hudHeight,
};

export type ElementId = 'fire' | 'water' | 'earth' | 'air';

export interface ElementDef {
  name: string;
  alchemy: string;
  color: number;
  glow: number;
  symbol: string;
  description: string;
}

export const ELEMENTS: Record<ElementId, ElementDef> = {
  fire:  { name: 'FOGO',  alchemy: 'Enxofre',  color: 0xff6b6b, glow: 0xffa94d, symbol: '/svg/alchemy-fire.svg', description: 'Chamas quentes e radiantes.' },
  water: { name: 'ÁGUA',  alchemy: 'Mercúrio', color: 0x74b9ff, glow: 0xa8e6f5, symbol: '/svg/alchemy-water.svg', description: 'Fluxo aquoso e gelado.' },
  earth: { name: 'TERRA', alchemy: 'Sal',      color: 0x81c784, glow: 0xc8e6c9, symbol: '/svg/alchemy-earth.svg', description: 'Energia mineral e natural.' },
  air:   { name: 'AR',  alchemy: 'Ar',        color: 0xc9d6df, glow: 0xeef4f8, symbol: '/svg/alchemy-air.svg', description: 'Magia arcana pura.' },
};

export type BombId = 'normal' | 'mega' | 'pierce' | 'remote';

export interface BombDef {
  label: string;
  radius: number;
  fuse: number;
  desc: string;
  element: ElementId;
  pierce?: boolean;
  remote?: boolean;
}

export const BOMB_TYPES: Record<BombId, BombDef> = {
  normal: { label: 'Poção de Fogo',  radius: 2, fuse: 2000,    desc: 'Poção básica: rápida e confiável.', element: 'fire' },
  mega:   { label: 'Poção de Água',     radius: 3, fuse: 2400,    desc: 'Alcance maior, mas o fusível é mais lento.', element: 'water' },
  pierce: { label: 'Poção de Terra', radius: 2, fuse: 2200,    desc: 'Atravessa caixotes e limpa uma fileira.', element: 'earth', pierce: true },
  remote: { label: 'Poção de Ar',   radius: 2, fuse: Infinity,desc: 'Explode quando você quiser (tecla D).', element: 'air', remote: true },
};

export const BOMB_ORDER: BombId[] = ['normal', 'mega', 'pierce', 'remote'];

export const EMPTY = 0;
export const WALL = 1;
export const BLOCK = 2;
export const BRAZIER = 3; // brazier of the braziers stage (game/objective.ts): an obstacle that only fire lights

export const DIRS: ReadonlyArray<readonly [number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
