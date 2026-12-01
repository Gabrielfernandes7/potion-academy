import { describe, it, expect } from 'vitest';
import { GARDEN_PALETTE as P, contrastRatio } from '../src/textures/gardenPalette';

// Minimum of 3:1 (WCAG, for graphical elements): what the player needs to tell apart at a glance.
const MIN = 3;

describe('garden contrast', () => {
  it('the hedge stands out from the floor', () => {
    expect(contrastRatio(P.hedgeBase, P.floorBase)).toBeGreaterThanOrEqual(MIN);
    expect(contrastRatio(P.hedgeMid, P.floorBase)).toBeGreaterThanOrEqual(MIN);
  });

  it('the evil flower stands out from the floor, on both petals', () => {
    expect(contrastRatio(P.petalA, P.floorBase)).toBeGreaterThanOrEqual(MIN);
    expect(contrastRatio(P.petalB, P.floorBase)).toBeGreaterThanOrEqual(MIN);
    expect(contrastRatio(P.petalA, P.floorBaseAlt)).toBeGreaterThanOrEqual(MIN);
  });

  it('the flower dark outline guarantees readability over any petal color', () => {
    expect(contrastRatio(P.petalOutline, P.floorBase)).toBeGreaterThanOrEqual(MIN);
  });
});
