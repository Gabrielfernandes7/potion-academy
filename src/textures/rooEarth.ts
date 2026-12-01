// Earth Roo (the earth transformation): a cape of earth and moss, with salt on top. Same mold as rooWater.ts: the
// stage goes from 1 (earthy cape) to 4 (salt crystals around and cracks at the feet); the flicker phase (0 to 7)
// makes the grains fall and the crystals turn. No Phaser: canvas 2D only.
import { recolorCloak, type CloakPalette } from './rooRecolor';
import type { FireDir } from './rooFire';

export interface EarthOpts {
  dir: FireDir;
  frame: number; // 0 a 3 (caminhada)
  tick?: number; // flicker phase (0 to 7)
  stage?: number; // 0 = original; 1 = earthy cape; 2 = salt grains; 3 = crystals; 4 = more crystals and cracks (default)
}

const PALETTE: CloakPalette = {
  gradient: [0x8bc34a, 0x6d9a3c, 0x7a5a36, 0x5d4228, 0x3e2b1a], // moss on the shoulder, earth on the hem
  detailLight: 0xf4f0e0, // sal
  detailWarm: 0xd9d0b4,
};

type Ctx = CanvasRenderingContext2D;
const px = (c: Ctx, x: number, y: number, color: string): void => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), 1, 1); };

// Salt crystal in pixels: a 3 to 5 px diamond, white with a gray lower face and a glint.
function crystal(c: Ctx, cx: number, cy: number, r: number, twinkle: boolean): void {
  for (let dy = -r; dy <= r; dy++) {
    const half = r - Math.abs(dy);
    for (let dx = -half; dx <= half; dx++) px(c, cx + dx, cy + dy, dy > 0 || dx > 0 ? '#cfc8ae' : '#f6f2e2');
  }
  px(c, cx, cy - r, '#8a7f60');
  px(c, cx, cy + r, '#8a7f60');
  if (twinkle) px(c, cx - 1, cy - 1, '#ffffff');
}

export function makeEarthRoo(
  src: CanvasImageSource & { width: number; height: number },
  o: EarthOpts,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.drawImage(src, 0, 0);
  const stage = o.stage ?? 4;
  if (stage < 1) return out;
  const img = ctx.getImageData(0, 0, w, h);
  recolorCloak(img.data, w, h, PALETTE);
  ctx.putImageData(img, 0, 0);

  const tick = (o.tick ?? o.frame) % 8;
  const cx = w / 2;
  // salt grains falling from the sides (stage 2 onward)
  if (stage >= 2) {
    for (let i = 0; i < 3; i++) {
      const x = [7, cx + 1, w - 8][i];
      const y = 12 + ((tick * 2 + i * 8) % (h - 20));
      px(ctx, x, y, '#f4f0e0'); px(ctx, x, y + 1, '#cfc8ae');
    }
  }
  // salt crystals slowly turning around the body (stage 3 onward)
  if (stage >= 3) {
    const n = stage === 3 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const a = (tick / 8 + i / n) * Math.PI * 2;
      crystal(ctx, cx + Math.cos(a) * 16, h * 0.56 + Math.sin(a) * 11, i === 0 ? 3 : 2, (tick + i) % 3 === 0);
    }
  }
  // stage 4: cracked ground at the feet (pulsing cracks) and points of light
  if (stage >= 4) {
    const reach = 9 + (tick % 4);
    for (const dir of [-1, 1]) {
      for (let k = 0; k < reach; k++) px(ctx, cx + dir * (4 + k), h - 3 + ((k * 7 + tick) % 3 === 0 ? 1 : 0) - (k % 2), '#3e2b1a');
    }
    for (let i = 0; i < 4; i++) {
      if ((tick + i * 2) % 4 !== 0) continue;
      px(ctx, 4 + ((i * 11 + tick * 5) % (w - 8)), 6 + ((i * 17 + tick * 3) % (h - 16)), '#ffffff');
    }
  }
  return out;
}
