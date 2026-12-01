// Grid rules (pure, no Phaser): which tile is a wall, where crates spawn, where the door is
// and when Roo can enter a tile. MainScene draws what these values decide.
import { BLOCK, EMPTY, WALL } from '../config';
import { random } from './rng';

export type Tiles = number[][];
export type BossSpawn = 'top' | 'bottom';

export interface Cell {
  x: number;
  y: number;
}

// Wall: the border and the tiles with even coordinates (x and y even), as in classic bomb games.
export function isWallCell(x: number, y: number, cols: number, rows: number): boolean {
  return x === 0 || y === 0 || x === cols - 1 || y === rows - 1 || (x % 2 === 0 && y % 2 === 0);
}

// Free area around the spawn, so there is always an escape route.
// With a boss, its corner also stays free (Belladonna at the bottom, Mandrake at the top).
export function isSpawnSafe(
  x: number,
  y: number,
  cols: number,
  rows: number,
  bossSpawn?: BossSpawn,
): boolean {
  if (bossSpawn) {
    const r = bossSpawn === 'top' ? 1 : rows - 2;
    const c = cols - 2;
    if ((y === r && x >= c - 2) || (x === c && Math.abs(y - r) <= 2)) return true;
  }
  return (y === 1 && x <= 3) || (x === 1 && y <= 3);
}

export interface BuiltTiles {
  tiles: Tiles;
  // "x,y" keys of the generated crates (MainScene creates a sprite for each one)
  blockKeys: string[];
}

// Builds the grid. `roll` returns a number in [0, 1): injectable so the test is deterministic.
export function buildTiles(
  cols: number,
  rows: number,
  blockChance: number,
  safe: (x: number, y: number) => boolean,
  roll: () => number = random,
): BuiltTiles {
  const tiles: Tiles = [];
  const blockKeys: string[] = [];
  for (let y = 0; y < rows; y++) {
    tiles[y] = [];
    for (let x = 0; x < cols; x++) {
      if (isWallCell(x, y, cols, rows)) {
        tiles[y][x] = WALL;
      } else if (roll() < blockChance && !safe(x, y)) {
        tiles[y][x] = BLOCK;
        blockKeys.push(cellKey(x, y));
      } else {
        tiles[y][x] = EMPTY;
      }
    }
  }
  return { tiles, blockKeys };
}

// Door tile (bottom right corner, inside the wall). Without a door, returns -1,-1.
export function doorCell(cols: number, rows: number, hasDoor: boolean): Cell {
  return hasDoor ? { x: cols - 2, y: rows - 2 } : { x: -1, y: -1 };
}

export function isInside(x: number, y: number, cols: number, rows: number): boolean {
  return x >= 0 && x < cols && y >= 0 && y < rows;
}

// Tile type, or null outside the grid.
export function tileAt(tiles: Tiles, cols: number, rows: number, x: number, y: number): number | null {
  if (!isInside(x, y, cols, rows)) return null;
  return tiles[y][x];
}

// What can stop Roo from entering a tile (already resolved by the scene: these are facts, not geometry).
export interface Occupancy {
  tile: number | null; // tile type (null = outside)
  bomb: boolean; // there is a bomb on the tile
  doorClosed: boolean; // it is the door and it is still closed
  rootedEnemy: boolean; // there is a ground-bound enemy (flower, idle frog) on the tile
}

export function isPassable(o: Occupancy): boolean {
  if (o.tile !== EMPTY) return false;
  return !o.bomb && !o.doorClosed && !o.rootedEnemy;
}

// "x,y" key used in the crate and sprite maps.
export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

// Keeps a text centered on `center` (width `width`) within [0, limit]: a wide warning near the edge of the
// grid does not leave the screen. If the text is wider than the space, it stays centered.
export function clampCenter(center: number, width: number, limit: number, margin = 3): number {
  const half = width / 2 + margin;
  if (half * 2 >= limit) return limit / 2;
  return Math.min(Math.max(center, half), limit - half);
}
