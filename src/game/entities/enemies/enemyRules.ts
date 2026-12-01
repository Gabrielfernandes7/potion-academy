// Pure enemy rules (no Phaser, testable). See game/entities/enemies/EnemySystem.ts.
import { DIRS, EMPTY } from '../../../config';
import { EnemyKind } from './defs';

// How many enemies of a kind exist.
export function countKind(enemies: ReadonlyArray<{ kind: EnemyKind }>, kind: EnemyKind): number {
  return enemies.filter(e => e.kind === kind).length;
}

export interface SpawnContext {
  tile: number; // tile content in the grid
  door: { x: number; y: number };
  player: { x: number; y: number };
  enemyAt: boolean; // there is already another enemy on the tile
  bombAt: boolean; // there is a potion on the tile
}

// Minimum distance (in tiles, Manhattan) between Roo and a newly spawned enemy.
export const MIN_SPAWN_DISTANCE = 5;

// Valid tile for an enemy to spawn: free, far from the door and from Roo, without another enemy or potion.
export function canSpawnEnemyAt(x: number, y: number, c: SpawnContext): boolean {
  if (c.tile !== EMPTY) return false;
  if (x === c.door.x && y === c.door.y) return false;
  if (Math.abs(x - c.player.x) + Math.abs(y - c.player.y) < MIN_SPAWN_DISTANCE) return false;
  if (c.enemyAt) return false;
  if (c.bombAt) return false;
  return true;
}

export interface MoveContext {
  from: { x: number; y: number };
  passWalls: boolean; // ghost: passes through walls, crates and potions, but does not leave the room
  door: { x: number; y: number };
  cols: number;
  rows: number;
  isFree: (x: number, y: number) => boolean;
  occupied: (x: number, y: number) => boolean; // another living enemy on the tile
}

// Directions where the enemy can take the next step (the choice between them is rolled by the system).
export function enemyMoveOptions(c: MoveContext): Array<readonly [number, number]> {
  const valid: Array<readonly [number, number]> = [];
  for (const [dx, dy] of DIRS) {
    const nx = c.from.x + dx;
    const ny = c.from.y + dy;
    if (nx === c.door.x && ny === c.door.y) continue;
    if (c.passWalls) {
      if (nx < 1 || ny < 1 || nx > c.cols - 2 || ny > c.rows - 2) continue;
    } else if (!c.isFree(nx, ny)) {
      continue;
    }
    if (c.occupied(nx, ny)) continue;
    valid.push([dx, dy]);
  }
  return valid;
}

// ---------- patrol (living lantern, copper clock) ----------

export interface Dir2 { x: number; y: number }

/**
 * The direction of a patroller's next step: keeps going forward; if the tile is not free, turns back; if behind is not free either,
 * tries the sides. Null if boxed in.
 */
export function patrolDir(
  from: { x: number; y: number }, dir: Dir2, canEnter: (x: number, y: number) => boolean,
): Dir2 | null {
  const neg = (n: number): number => (n === 0 ? 0 : -n); // no -0
  const tries: Dir2[] = [dir, { x: neg(dir.x), y: neg(dir.y) }, { x: dir.y, y: dir.x }, { x: neg(dir.y), y: neg(dir.x) }];
  for (const d of tries) {
    if (d.x === 0 && d.y === 0) continue;
    if (canEnter(from.x + d.x, from.y + d.y)) return d;
  }
  return null;
}

/** The copper clock's steps between pauses: every full lap, it stops. */
export const CLOCK_STEPS_BETWEEN_PAUSES = 8;
export const CLOCK_PAUSE_MS = 2000;

// ---------- salt mole ----------

export const MOLE_WALK_MS = 5000; // time walking before sinking
export const MOLE_BURROW_MS = 1400; // time underground (the mound warns where it will sprout)

/**
 * Where the mole sprouts: a free tile 2 or 3 steps (Manhattan) from Roo, never Roo's own nor a neighbour (the warning
 * needs time for Roo to react). Chooses by the roll `pick` (0 to 1). Null if there is no place.
 */
export function moleSpot(
  player: { x: number; y: number }, canEnter: (x: number, y: number) => boolean, cols: number, rows: number, pick: number,
): { x: number; y: number } | null {
  const options: Array<{ x: number; y: number }> = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const d = Math.abs(x - player.x) + Math.abs(y - player.y);
      if (d >= 2 && d <= 3 && canEnter(x, y)) options.push({ x, y });
    }
  }
  if (options.length === 0) return null;
  return options[Math.min(options.length - 1, Math.floor(pick * options.length))];
}

// ---------- scriptorium owl ----------

export const OWL_CYCLE_MS = 6000; // every so often, the owl marks Roo's tile
export const OWL_AIM_MS = 1000; // the circle warns for 1 s; whoever leaves the tile is not hit

// ---------- mercury slime ----------

export const SLIME_MAX_TOTAL = 6; // at most this many slimes at once (otherwise fire multiplies them endlessly)

/** On taking fire, the slime splits: the remaining life is shared in two halves (the bigger stays with the original). Null if it cannot. */
export function splitHp(hp: number): { keep: number; spawn: number } | null {
  if (hp < 2) return null;
  return { keep: Math.ceil(hp / 2), spawn: Math.floor(hp / 2) };
}

// ---------- barn rat ----------

export const RAT_FLEE_DISTANCE = 3; // Roo closer than this (Manhattan) makes it flee
export const RAT_ESCAPE_MS = 3500; // with the item, vanishes through the wall after this

const manhattan = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** The step (one of the four directions) that brings `from` closest to `to`; null if none gets closer. */
export function stepToward(
  from: { x: number; y: number }, to: { x: number; y: number }, canEnter: (x: number, y: number) => boolean,
): Dir2 | null {
  let best: Dir2 | null = null;
  let bestD = manhattan(from, to);
  for (const [dx, dy] of DIRS) {
    const x = from.x + dx;
    const y = from.y + dy;
    if (!canEnter(x, y)) continue;
    const d = manhattan({ x, y }, to);
    if (d < bestD) { bestD = d; best = { x: dx, y: dy }; }
  }
  return best;
}

/** The step that takes `from` farthest from `threat`; null if none gets farther (cornered). */
export function stepAway(
  from: { x: number; y: number }, threat: { x: number; y: number }, canEnter: (x: number, y: number) => boolean,
): Dir2 | null {
  let best: Dir2 | null = null;
  let bestD = manhattan(from, threat);
  for (const [dx, dy] of DIRS) {
    const x = from.x + dx;
    const y = from.y + dy;
    if (!canEnter(x, y)) continue;
    const d = manhattan({ x, y }, threat);
    if (d > bestD) { bestD = d; best = { x: dx, y: dy }; }
  }
  return best;
}

/** The nearest target in the list (Manhattan), or null if empty. */
export function nearestOf(from: { x: number; y: number }, targets: ReadonlyArray<{ x: number; y: number }>): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (const t of targets) {
    const d = manhattan(from, t);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

/** What the rat can carry: anything that is not a gem (a gem would vanish and the door would never open). */
export function stealable(type: string): boolean {
  return type !== 'gem';
}

// ---------- cauldron salamander ----------

export const SALAMANDER_HEAL = 4; // heals once per stage, when Roo comes close to it

// ---------- short chase (frog mage, issue #17) ----------

// The frog only chases when Roo is close (up to 2 tiles, Manhattan). Far away, it wanders at random as before. Roo walks
// 260 ms per tile and the frog takes 800 ms per step (test in tests/entities/stalk.test.ts): Roo always escapes by walking,
// but standing still near the frog (waiting for a potion's fuse) it catches up. It is tension without reflexes.
export const STALK_NOTICE_DISTANCE = 2;

/** The step that brings the chaser closer to Roo, if it notices Roo (up to `notice` tiles); null if Roo is far. */
export function stalkDir(
  from: { x: number; y: number }, me: { x: number; y: number }, canEnter: (x: number, y: number) => boolean,
  notice: number = STALK_NOTICE_DISTANCE,
): Dir2 | null {
  if (manhattan(from, me) > notice) return null;
  return stepToward(from, me, canEnter);
}
