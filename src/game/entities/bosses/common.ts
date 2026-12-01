// Pieces shared by all bosses (pure, no Phaser): map tile, phases and cross explosion area.
export interface Tile { x: number; y: number }
export type BossPhase = 1 | 2;

// Phase 2 ("furious") begins when life reaches half.
export function phaseFor(hp: number, maxHp: number): BossPhase {
  return hp <= maxHp / 2 ? 2 : 1;
}

const DIRS4: ReadonlyArray<readonly [number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];

// Tiles hit by a cross explosion. Obstacles (wall/crate) block the rest of the arm.
export function blastTiles(cx: number, cy: number, radius: number, isOpen: (x: number, y: number) => boolean): Tile[] {
  const tiles: Tile[] = [{ x: cx, y: cy }];
  for (const [dx, dy] of DIRS4) {
    for (let r = 1; r <= radius; r++) {
      const x = cx + dx * r;
      const y = cy + dy * r;
      if (!isOpen(x, y)) break;
      tiles.push({ x, y });
    }
  }
  return tiles;
}
