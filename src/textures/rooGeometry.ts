// Roo sprite geometry, with no Phaser dependency (testable).

// Extra room at the top of the texture: the ears and hat go past the tile's 40 px and used to be clipped.
export const ROO_HEAD_ROOM = 10;

// Vertical origin of the sprite: the texture point that matches the tile center.
export function rooOriginY(tile: number): number {
  return (tile / 2 + ROO_HEAD_ROOM) / (tile + ROO_HEAD_ROOM);
}

// Height of Roo's texture.
export function rooTextureHeight(tile: number): number {
  return tile + ROO_HEAD_ROOM;
}

// Origin at the feet: used to tilt the body rotating around the ground (menu).
export function rooFootOriginY(tile: number): number {
  const h = rooTextureHeight(tile);
  return (h - 3) / h;
}
