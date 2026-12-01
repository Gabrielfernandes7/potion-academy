// Recolor of Roo's cape, shared by the earth and air forms (fire and water have their own): swaps the
// cape's purple for a pixel-stepped gradient (from the top, light, to the hem, dark) and the gold for light
// details. No Phaser: 2D image data only.
export interface CloakPalette {
  gradient: readonly number[]; // from the top (light) to the hem (dark)
  detailLight: number; // dourado brilhante
  detailWarm: number; // shadow gold
}

const isPurple = (r: number, g: number, b: number): boolean => b > g + 8 && b >= r * 0.8;
const isGold = (r: number, g: number, b: number): boolean => r > 190 && b < 120 && g / r > 0.7;

function shade(pal: CloakPalette, x: number, y: number, r: number, top: number, span: number): number {
  const last = pal.gradient.length - 1;
  const t = Math.min(1, Math.max(0, (y - top) / span)) * last;
  let idx = Math.floor(t);
  if (t - idx > 0.5 && (x + y) % 2 === 0 && idx < last) idx++; // checkerboard on the border: no smooth gradient
  if (r < 75) idx = Math.min(last, idx + 1);
  else if (r > 110) idx = Math.max(0, idx - 1);
  return pal.gradient[idx];
}

export function recolorCloak(d: Uint8ClampedArray, w: number, h: number, pal: CloakPalette): void {
  let top = h;
  let bottom = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] >= 40 && isPurple(d[i], d[i + 1], d[i + 2])) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
    }
  }
  const span = Math.max(1, bottom - top);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 40) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let c = -1;
      if (isPurple(r, g, b)) c = shade(pal, x, y, r, top, span);
      else if (isGold(r, g, b)) c = r > 230 ? pal.detailLight : pal.detailWarm;
      if (c >= 0) { d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; }
    }
  }
}
