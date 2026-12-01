// Reach of an explosion (pure, testable). Instead of a ready list, it is a generator: the caller
// handles each tile (chain reaction, breaking a block) before asking for the next, so a tile that
// a reaction changed along the way is seen as it is now (same behavior as before).
import { BLOCK, BRAZIER, DIRS, WALL } from '../config';

export interface BlastTile {
  x: number;
  y: number;
  tile: number; // what was on the tile (BLOCK, EMPTY...); the origin tile comes with `origin: true`
  origin: boolean;
}

export function* walkBlast(
  ox: number,
  oy: number,
  radius: number,
  pierce: boolean,
  getTile: (x: number, y: number) => number | null,
): Generator<BlastTile> {
  yield { x: ox, y: oy, tile: getTile(ox, oy) ?? 0, origin: true };
  for (const [dx, dy] of DIRS) {
    for (let r = 1; r <= radius; r++) {
      const x = ox + dx * r;
      const y = oy + dy * r;
      const tile = getTile(x, y);
      if (tile === null || tile === WALL) break; // parede e borda param o raio
      yield { x, y, tile, origin: false };
      if (tile === BRAZIER) break; // the brazier absorbs the explosion (and is lit by it, if it is fire)
      if (tile === BLOCK && !pierce) break; // a block stops the ray, except for the telluric potion
    }
  }
}
