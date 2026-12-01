import Phaser from 'phaser';
import type { BombId, ElementId } from '../config';
import type { PickupType } from './rewards';
import type { Upgrades } from './upgrades';
import type { EnemyKind } from './entities/enemies/defs';
import type { BossId } from './stages/types';
import type { FormId } from './forms/types';

export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Player {
  gridX: number;
  gridY: number;
  dir: { x: number; y: number };
  facing: Facing;
  moving: boolean;
  hp: number;
  invulnerable: number;
  upgrades: Upgrades; // range and flasks per potion
  speedUp: number;
}

export interface Bomb {
  gridX: number;
  gridY: number;
  type: BombId;
  element: ElementId;
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image; // element glow behind the flask
  sparkMs: number; // time until the next fuse spark (emitted by the particle pool, not by its own emitter)
  fuseMs: number; // total fuse (Infinity on remote potions)
  age: number; // ms since it was placed
  timer: number;
  detonated: boolean;
}

export interface Pickup {
  gridX: number;
  gridY: number;
  type: PickupType;
  prize?: PickupType; // item the chest holds (rolled at spawn)
  potion?: BombId; // range/flask power-up: the potion it strengthens (rolled at spawn)
  sprite: Phaser.GameObjects.Image;
  halo?: Phaser.GameObjects.Image;
}

export interface Enemy {
  kind: EnemyKind;
  gridX: number;
  gridY: number;
  sprite: Phaser.GameObjects.Image;
  moveTimer: number;
  alive: boolean;
  // step animation: moveT goes from 0 to ENEMY_STEP_MS; after that the sprite only sways (phase)
  moveT: number;
  fromX: number;
  fromY: number;
  hopY: boolean; // the step is vertical: the hop is bigger
  phase: number;
  lashMs: number; // evil flower: time until the next thorn lash
  dir: { x: number; y: number }; // patrol: the direction of the step
  steps: number; // patrol: steps taken since the last pause
  actMs: number; // mole/owl: time until the next action (sink, dive)
  state: 'walk' | 'burrowed' | 'aim'; // mole: underground; owl: marking the tile
  target: { x: number; y: number } | null; // tile where it sprouts or dives
  loot: { type: PickupType; prize?: PickupType; potion?: BombId } | null; // rat: the item it stole
  used: boolean; // salamander: already warmed Roo on this stage
  chases: boolean; // the stage rule asks for chasing (EnemyRule.chase); without it, the frog wanders at random
  noticed: boolean; // frog: is chasing Roo (the "!" warns when it starts)
  trapMs: number; // trapped in a Water Roo soap bubble: does not walk, hurt or lash until it pops
  fxCooldown: number; // avoids repeating the "IMUNE" notice and the damage every frame while the explosion lasts
  hp: number;
  maxHp: number;
  bar: Phaser.GameObjects.Graphics; // life bar (appears after the first hit)
  badge: Phaser.GameObjects.Image | null; // weakness badge over the enemy (game/entities/badge.ts); null for harmless ones
}

export interface Explosion {
  x: number;
  y: number;
  timer: number;
  key: string;
  hitPlayer: boolean;
  element: ElementId; // which potion it came from: defines the effect on whoever is hit
  fromRoo?: boolean; // Roo's potion or Blaze: only these get the transformation's fire bonus
}

export interface PowerupCounts {
  bomb_up: number;
  fire_up: number;
  speed_up: number;
  time_up: number;
}

// What the player carries from stage 1 to stage 2.
export interface Carry {
  hp: number;
  upgrades: Upgrades;
  speedUp: number;
  bombType: import('../config').BombId;
}

// Data passed when restarting MainScene (no data = starts on stage 1).
export interface StageData {
  stage?: number;
  carry?: Carry;
  arena?: BossId; // Arena training against this boss (stage = ARENA_STAGE; nothing counts for the campaign)
  form?: FormId; // in the Arena: the locked transformation Roo fights in (endless; training only)
  seed?: number; // seed for the stage's rolls (game/rng.ts); without it, `?seed=` in the URL or a new one
  duel?: BossId; // with `arena`: boss duel (arena against duel, without Roo; game/duel.ts)
}
