import { describe, expect, it } from 'vitest';
import { BLOCK, EMPTY, WALL } from '../src/config';
import {
  buildTiles, cellKey, clampCenter, doorCell, isPassable, isSpawnSafe, isWallCell, tileAt,
} from '../src/game/grid';

const COLS = 15;
const ROWS = 13;

describe('muralha', () => {
  it('the border and the tiles with even coordinates (both even) are walls', () => {
    expect(isWallCell(0, 5, COLS, ROWS)).toBe(true);
    expect(isWallCell(COLS - 1, 5, COLS, ROWS)).toBe(true);
    expect(isWallCell(4, 0, COLS, ROWS)).toBe(true);
    expect(isWallCell(4, ROWS - 1, COLS, ROWS)).toBe(true);
    expect(isWallCell(2, 4, COLS, ROWS)).toBe(true);
  });

  it('interior tiles with an odd coordinate are not walls', () => {
    expect(isWallCell(3, 3, COLS, ROWS)).toBe(false);
    expect(isWallCell(2, 3, COLS, ROWS)).toBe(false);
    expect(isWallCell(3, 2, COLS, ROWS)).toBe(false);
  });
});

describe('spawn area', () => {
  it('Roo spawns with the escape route free in the top left corner', () => {
    expect(isSpawnSafe(1, 1, COLS, ROWS)).toBe(true);
    expect(isSpawnSafe(3, 1, COLS, ROWS)).toBe(true);
    expect(isSpawnSafe(1, 3, COLS, ROWS)).toBe(true);
    expect(isSpawnSafe(4, 1, COLS, ROWS)).toBe(false);
  });

  it('boss at the bottom: the tiles around the bottom right corner stay free', () => {
    const r = ROWS - 2;
    const c = COLS - 2;
    expect(isSpawnSafe(c, r, COLS, ROWS, 'bottom')).toBe(true);
    expect(isSpawnSafe(c - 2, r, COLS, ROWS, 'bottom')).toBe(true);
    expect(isSpawnSafe(c, r - 2, COLS, ROWS, 'bottom')).toBe(true);
    expect(isSpawnSafe(c - 3, r, COLS, ROWS, 'bottom')).toBe(false);
  });

  it('boss at the top: the free area is on row 1, in the top right corner', () => {
    const c = COLS - 2;
    expect(isSpawnSafe(c, 1, COLS, ROWS, 'top')).toBe(true);
    expect(isSpawnSafe(c, 3, COLS, ROWS, 'top')).toBe(true);
    expect(isSpawnSafe(c, ROWS - 2, COLS, ROWS, 'top')).toBe(false);
  });
});

describe('buildTiles', () => {
  it('without crates (chance 0), the grid is only walls and floor', () => {
    const { tiles, blockKeys } = buildTiles(COLS, ROWS, 0, () => false, () => 0.5);
    expect(blockKeys).toEqual([]);
    expect(tiles[0][0]).toBe(WALL);
    expect(tiles[3][3]).toBe(EMPTY);
  });

  it('with chance 1, every floor tile outside the safe area becomes a crate', () => {
    const safe = (x: number, y: number): boolean => isSpawnSafe(x, y, COLS, ROWS);
    const { tiles, blockKeys } = buildTiles(COLS, ROWS, 1, safe, () => 0);
    expect(tiles[3][3]).toBe(BLOCK);
    expect(tiles[1][1]).toBe(EMPTY); // spawn safe area
    expect(blockKeys).toContain(cellKey(3, 3));
    expect(blockKeys).not.toContain(cellKey(1, 1));
  });

  it('each crate key matches its position on the grid', () => {
    const { tiles, blockKeys } = buildTiles(COLS, ROWS, 0.5, () => false, () => 0.1);
    for (const key of blockKeys) {
      const [x, y] = key.split(',').map(Number);
      expect(tiles[y][x]).toBe(BLOCK);
    }
  });

  it('the roll is consumed once per tile that is not a wall (fixed order)', () => {
    let calls = 0;
    buildTiles(COLS, ROWS, 0.5, () => false, () => { calls++; return 0.9; });
    const walls = (() => {
      let n = 0;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (isWallCell(x, y, COLS, ROWS)) n++;
      return n;
    })();
    expect(calls).toBe(COLS * ROWS - walls);
  });
});

describe('porta e consultas', () => {
  it('the door is in the bottom right corner, inside the wall', () => {
    expect(doorCell(COLS, ROWS, true)).toEqual({ x: COLS - 2, y: ROWS - 2 });
  });

  it('without a door (boss), the coordinates are -1, which never match a tile', () => {
    expect(doorCell(COLS, ROWS, false)).toEqual({ x: -1, y: -1 });
  });

  it('tileAt returns null outside the grid and the type inside', () => {
    const { tiles } = buildTiles(COLS, ROWS, 0, () => false, () => 0.5);
    expect(tileAt(tiles, COLS, ROWS, -1, 0)).toBeNull();
    expect(tileAt(tiles, COLS, ROWS, COLS, 0)).toBeNull();
    expect(tileAt(tiles, COLS, ROWS, 0, 0)).toBe(WALL);
  });
});

describe('isPassable', () => {
  const free = { tile: EMPTY, bomb: false, doorClosed: false, rootedEnemy: false };

  it('free floor is passable', () => {
    expect(isPassable(free)).toBe(true);
  });

  it('wall, crate, outside the grid, bomb, closed door and rooted enemy block', () => {
    expect(isPassable({ ...free, tile: WALL })).toBe(false);
    expect(isPassable({ ...free, tile: BLOCK })).toBe(false);
    expect(isPassable({ ...free, tile: null })).toBe(false);
    expect(isPassable({ ...free, bomb: true })).toBe(false);
    expect(isPassable({ ...free, doorClosed: true })).toBe(false);
    expect(isPassable({ ...free, rootedEnemy: true })).toBe(false);
  });
});

describe('clampCenter (warnings inside the grid)', () => {
  it('does not move what already fits', () => {
    expect(clampCenter(300, 100, 600)).toBe(300);
  });
  it('pushes inward at the left and right edges', () => {
    expect(clampCenter(20, 120, 600)).toBe(63); // half the width + margin
    expect(clampCenter(590, 120, 600)).toBe(537);
  });
  it('a text wider than the space stays centered', () => {
    expect(clampCenter(10, 700, 600)).toBe(300);
  });
});
