import { describe, expect, it } from 'vitest';
import {
  FOG_MAX_RADIUS, FOG_MIN_RADIUS, clampFogRadius, fogRadiusPx,
} from '../../src/game/effects/fogRules';

describe('fog: radius', () => {
  it('the radius stays between the minimum and the maximum', () => {
    expect(clampFogRadius(0)).toBe(FOG_MIN_RADIUS);
    expect(clampFogRadius(99)).toBe(FOG_MAX_RADIUS);
    expect(clampFogRadius(3)).toBe(3);
  });
  it('without breathing the radius is fixed; breathing, it varies a little around the base', () => {
    expect(fogRadiusPx(3, 40, 123, false)).toBe(120);
    for (let t = 0; t < 4000; t += 100) {
      const r = fogRadiusPx(3, 40, t, true);
      expect(r).toBeGreaterThanOrEqual(120 * 0.94);
      expect(r).toBeLessThanOrEqual(120 * 1.06);
    }
  });
});
