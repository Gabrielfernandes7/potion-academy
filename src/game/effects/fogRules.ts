// Pure fog rules (no Phaser, testable). The drawing lives in Fog.ts.
// The fog covers the stage and leaves a clear circle around Roo; the radius is in tiles and "breathes" a little.

export const FOG_MIN_RADIUS = 1.5;
export const FOG_MAX_RADIUS = 8;
export const FOG_DARKNESS = 0.96;// fog opacity outside the circle (0 = none, 1 = black)
const BREATH = 0.05;             // quanto o raio varia (5%)
const BREATH_MS = 1800;          // duration of one breath

// Radius in tiles, clamped to the limits (so it is never blind nor fogless).
export function clampFogRadius(radiusTiles: number): number {
  return Math.min(FOG_MAX_RADIUS, Math.max(FOG_MIN_RADIUS, radiusTiles));
}

// Radius in pixels at an instant: the base radius with a slow breath (without it, the radius is fixed).
export function fogRadiusPx(radiusTiles: number, tile: number, timeMs: number, breathe = true): number {
  const base = clampFogRadius(radiusTiles) * tile;
  if (!breathe) return base;
  return base * (1 + BREATH * Math.sin((timeMs / BREATH_MS) * Math.PI * 2));
}
