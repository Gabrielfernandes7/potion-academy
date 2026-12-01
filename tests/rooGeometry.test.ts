import { describe, expect, it } from 'vitest';
import { ROO_HEAD_ROOM, rooFootOriginY, rooOriginY, rooTextureHeight } from '../src/textures/rooGeometry';

describe('Roo geometry', () => {
  it('the texture gets the head room above the tile', () => {
    expect(rooTextureHeight(40)).toBe(40 + ROO_HEAD_ROOM);
  });

  it('the sprite origin keeps the tile center at the same point as before', () => {
    const tile = 40;
    const originPx = rooOriginY(tile) * rooTextureHeight(tile);
    // the tile center sits ROO_HEAD_ROOM px lower inside the texture
    expect(originPx).toBeCloseTo(tile / 2 + ROO_HEAD_ROOM, 10);
  });

  it('the feet origin sits near the bottom of the texture', () => {
    const tile = 40;
    const feet = rooFootOriginY(tile) * rooTextureHeight(tile);
    expect(feet).toBe(rooTextureHeight(tile) - 3);
  });
});
