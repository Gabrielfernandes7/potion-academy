// Common enemy data (no game logic): movement, texture and whether it blocks the tile.
// Life, weaknesses, resistances and immunities live in ../profiles.ts. For a new enemy:
// add the kind to EnemyKind, a line to ENEMY_TYPES, the profile to profiles.ts, the texture
// in src/textures/ and the movement in enemies/EnemySystem.ts (MOTION). See docs/14-estrutura-do-codigo.md.
import type { ElementId } from '../../../config';
import { PROFILES } from '../profiles';

export type EnemyKind = 'frog' | 'ghost' | 'flower' | 'lantern' | 'clock' | 'mole' | 'owl' | 'slime' | 'sentinel' | 'rat' | 'salamander';

// How the enemy acts: 'wander' walks at random; 'stalk' walks at random but chases Roo when Roo is close
// (enemyRules.stalkDir); 'patrol' walks in a straight line and turns back on hitting something; 'burrow' sinks and sprouts near Roo;
// 'dive' marks Roo's tile and dives onto it; 'rooted' stays fixed (the flower).
export type EnemyBehavior = 'wander' | 'stalk' | 'patrol' | 'burrow' | 'dive' | 'rooted' | 'thief' | 'friend';

export interface EnemyDef {
  name: string;
  texture: string;
  moveInterval: number; // ms between steps (Infinity: does not move)
  stepMs: number; // duration of one step's animation
  passWalls: boolean; // passes through walls, crates and potions
  rooted: boolean; // fixed to the ground: blocks the tile it is on
  behavior: EnemyBehavior;
  harmless?: boolean; // does not hurt on contact (rat, salamander)
}

export const ENEMY_TYPES: Record<EnemyKind, EnemyDef> = {
  frog:   { name: 'Sapo mago',   texture: 'enemy',        moveInterval: 800,      stepMs: 300, passWalls: false, rooted: false, behavior: 'stalk' },
  ghost:  { name: 'Fantasma',    texture: 'enemy_ghost',  moveInterval: 1500,     stepMs: 700, passWalls: true,  rooted: false, behavior: 'wander' },
  flower: { name: 'Flor do mal', texture: 'enemy_flower', moveInterval: Infinity, stepMs: 300, passWalls: false, rooted: true,  behavior: 'rooted' },
  lantern: { name: 'Lanterna viva',       texture: 'enemy_lantern', moveInterval: 700,  stepMs: 280, passWalls: false, rooted: false, behavior: 'patrol' },
  clock:   { name: 'Relógio de cobre',    texture: 'enemy_clock',   moveInterval: 1000, stepMs: 380, passWalls: false, rooted: false, behavior: 'patrol' },
  mole:    { name: 'Toupeira de sal',     texture: 'enemy_mole',    moveInterval: 900,  stepMs: 320, passWalls: false, rooted: false, behavior: 'burrow' },
  slime:   { name: 'Gosma de mercúrio',  texture: 'enemy_slime',   moveInterval: 1300, stepMs: 520, passWalls: false, rooted: false, behavior: 'wander' },
  sentinel: { name: 'Sentinela de cera',  texture: 'enemy_sentinel', moveInterval: 1500, stepMs: 600, passWalls: false, rooted: false, behavior: 'patrol' },
  rat:     { name: 'Ratinho do celeiro',  texture: 'enemy_rat',     moveInterval: 380,  stepMs: 190, passWalls: false, rooted: false, behavior: 'thief', harmless: true },
  salamander: { name: 'Salamandra do caldeirão', texture: 'enemy_salamander', moveInterval: 2200, stepMs: 600, passWalls: false, rooted: false, behavior: 'friend', harmless: true },
  owl:     { name: 'Coruja do scriptorium', texture: 'enemy_owl',   moveInterval: 1100, stepMs: 400, passWalls: true,  rooted: false, behavior: 'dive' },
};

// Immunity comes from the character table (profiles.ts).
export function isImmune(kind: EnemyKind, element: ElementId): boolean {
  return PROFILES[kind].immune.includes(element);
}
