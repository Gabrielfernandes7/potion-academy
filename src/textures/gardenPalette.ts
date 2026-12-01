// Garden palette (stage 4), in a pure file (no Phaser) so it can be tested.
// Rule: light, low-saturation floor, dark hedge, evil flower in a warm color.
// Tests in tests/gardenContrast.test.ts guarantee a minimum contrast between them.

export const GARDEN_PALETTE = {
  // floor: pale moss green, almost a dry-grass path
  floorBase: 0x9db07a,
  floorBladeDark: 0x6f8553,
  floorBladeLight: 0xc1d19a,
  floorBaseAlt: 0x92a872,
  // hedge: very dark, to look like a solid obstacle
  hedgeBase: 0x14261a,
  hedgeMid: 0x24422b,
  hedgeLight: 0x3a6240,
  hedgeEdge: 0x4f7d52,
  // evil flower: warm magenta petals, near-black outline
  petalA: 0x9c1046,
  petalB: 0x8f1a1a,
  petalOutline: 0x2a0a2e,
  petalCore: 0x4a1747,
  stem: 0x2e5a22,
  stemDark: 0x1b3d14,
} as const;

// WCAG contrast ratio between two colors (1 to 21).
function luminance(color: number): number {
  const channel = (c: number): number => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = channel((color >> 16) & 0xff);
  const g = channel((color >> 8) & 0xff);
  const b = channel(color & 0xff);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: number, b: number): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
