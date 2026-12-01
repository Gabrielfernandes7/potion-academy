// Version: red+white cape, FIRE HAT (gradient + wavy tip), FLAME PATTERN on the
// cloak's hem (Hokage cape style) and MANY sparks spread over the character.
// The positions come from the same math as roo.ts
// (cx, cy, step sway, wand); the body colors are detected from the texture's pixels.
// No Phaser: canvas 2D only.

export type FireDir = 'down' | 'up' | 'side';
export type FireIntensity = 'low' | 'medium' | 'high';
export type CloakPalette = 'red-white' | 'red-yellow' | 'original';

export interface FireOpts {
  dir: FireDir;
  frame: number; // 0 to 3 (walking); sleeping uses 0 or 1
  sleep?: boolean;
  intensity?: FireIntensity; // default: 'high'
  cloakPalette?: CloakPalette; // default: 'red-white'
  // Flame flicker phase (0 to 7). Without it, uses the body frame (0 to 3).
  tick?: number;
  // Transformation stage (Roo catches the fire little by little):
  // 0 = original (purple cape, no fire); 1 = red gradient cape; 2 = flaming hat, wand and eyes;
  // 3 = flaming cloak and ears; 4 = sparks and embers. Default: 4 (complete).
  stage?: number;
}

// ---------------------------------------------------------------- paletas
export const FIRE = {
  ash: 0x3a1a10,
  dark: 0xd6452f,
  mid: 0xffa94d,
  light: 0xfff0b0,
  white: 0xfffbe0,
  eye: 0xff8a1f,
} as const;

export const CLOAK = {
  red: 0xc62828,
  redDark: 0x8e1c1c,
  white: 0xfff5e0,
  whiteWarm: 0xffe0b0,
  yellow: 0xffd000,
  yellowL: 0xffe680,
} as const;

// Red gradient of the cape, from the top (light) to the hem (dark). Each band is one pixel step.
export const CLOAK_GRADIENT = [0xe53935, 0xc62828, 0xa31d1d, 0x8e1c1c, 0x6a1414] as const;

export const FIRE_PALETTE: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'contorno', hex: '#1c1410' },
  { name: 'corpo (pelo)', hex: '#ff9a3a' },
  { name: 'capa vermelha', hex: '#c62828' },
  { name: 'capa vermelha escura', hex: '#8e1c1c' },
  { name: 'detalhe branco', hex: '#fff5e0' },
  { name: 'branco quente (sombra)', hex: '#ffe0b0' },
  { name: 'realce amarelo', hex: '#ffd000' },
  { name: 'realce amarelo claro', hex: '#ffe680' },
  { name: 'brasa escura', hex: '#3a1a10' },
  { name: 'chama escura', hex: '#d6452f' },
  { name: 'chama média', hex: '#ffa94d' },
  { name: 'chama clara', hex: '#fff0b0' },
  { name: 'núcleo quente', hex: '#fffbe0' },
  { name: 'olhos', hex: '#ff8a1f' },
];

const TILE = 40;
const HEAD_ROOM = 10;
// eight phases: the flame swings to one side and the other without repeating the pattern every frame
const WOBBLE = [0, -1, 0, 1, -1, 0, 1, 0];

type Px = readonly [number, number, number, number];
type Put = (x: number, y: number, c: number) => void;
type PutIfEmpty = (x: number, y: number, c: number) => void;

// ---------------------------------------------------------------- source detectors
// Purple of the cape, including the alpha blends (outline, highlight and shadow of the cloak). Before, the rule
// ignored duller tones, which stayed purple after the recolor.
const isPurple = (r: number, g: number, b: number): boolean => b > g + 8 && b >= r * 0.8;
const isGold = (r: number, g: number, b: number): boolean => r > 190 && b < 120 && g / r > 0.7;
const isFur = (r: number, g: number, b: number): boolean => r > 170 && g > 70 && g < 175 && b < 100;
const isOutline = (r: number, g: number, b: number, a: number): boolean =>
  a > 128 && r < 60 && g < 50 && b < 50;

// ---------------------------------------------------------------- post-recolor detectors
const pack = (c: number): number =>
  ((c >> 16) & 255) | (((c >> 8) & 255) << 8) | ((c & 255) << 16);

const RED_SET = new Set<number>([...CLOAK_GRADIENT.map(c => pack(c)), pack(CLOAK.redDark)]);
const WHITE_SET = new Set<number>([pack(CLOAK.white), pack(CLOAK.whiteWarm)]);
const YELLOW_SET = new Set<number>([pack(CLOAK.yellow), pack(CLOAK.yellowL)]);

const isRedCloak = (r: number, g: number, b: number): boolean =>
  RED_SET.has(r | (g << 8) | (b << 16));
const isWhiteDetail = (r: number, g: number, b: number): boolean =>
  WHITE_SET.has(r | (g << 8) | (b << 16));
const isYellowDetail = (r: number, g: number, b: number): boolean =>
  YELLOW_SET.has(r | (g << 8) | (b << 16));

// ---------------------------------------------------------------- recolor
// Cape color at a height: the step comes from the vertical position; the original shadow darkens one step and the
// light brightens one. On the border between steps, a checkerboard (no smooth gradient, pixel style).
function cloakShade(x: number, y: number, r: number, top: number, span: number): number {
  const last = CLOAK_GRADIENT.length - 1;
  const t = Math.min(1, Math.max(0, (y - top) / span)) * last;
  let idx = Math.floor(t);
  const frac = t - idx;
  if (frac > 0.5 && (x + y) % 2 === 0 && idx < last) idx++;
  if (r < 75) idx = Math.min(last, idx + 1);
  else if (r > 110) idx = Math.max(0, idx - 1);
  return CLOAK_GRADIENT[idx];
}

function recolorCloak(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  palette: CloakPalette,
): void {
  if (palette === 'original') return;
  // cape height (first and last row with purple), to spread the gradient
  let top = h;
  let bottom = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] >= 40 && isPurple(d[i], d[i + 1], d[i + 2])) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  const span = Math.max(1, bottom - top);
  const detail = palette === 'red-white' ? 'white' : 'yellow';
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 40) continue;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (isPurple(r, g, b)) {
        const c = cloakShade(x, y, r, top, span);
        d[i] = (c >> 16) & 255;
        d[i + 1] = (c >> 8) & 255;
        d[i + 2] = c & 255;
      } else if (isGold(r, g, b)) {
        let c: number;
        if (detail === 'white') c = r > 230 ? CLOAK.white : CLOAK.whiteWarm;
        else c = r > 230 ? CLOAK.yellowL : CLOAK.yellow;
        d[i] = (c >> 16) & 255;
        d[i + 1] = (c >> 8) & 255;
        d[i + 2] = c & 255;
      }
    }
  }
}

// ---------------------------------------------------------------- flame tongue
function flameTongue(
  put: Put,
  putEmpty: PutIfEmpty,
  x: number,
  baseY: number,
  h: number,
  phase: number,
  over = false,
): void {
  if (h <= 0) return;
  const draw = over ? put : putEmpty;
  const wob = WOBBLE[phase % 4];
  for (let row = 0; row < h; row++) {
    const y = baseY - row;
    const t = row / Math.max(1, h - 1);
    if (row === 0) {
      draw(x - 1, y, FIRE.dark);
      draw(x, y, FIRE.mid);
      draw(x + 1, y, FIRE.dark);
    } else if (t < 0.55) {
      draw(x - 1, y, FIRE.mid);
      draw(x, y, FIRE.light);
      draw(x + 1, y, FIRE.mid);
    } else if (t < 0.85) {
      draw(x + wob, y, FIRE.light);
    } else {
      draw(x + wob, y, FIRE.white);
    }
  }
}

// ---------------------------------------------------------------- main transformation
export function makeFireRoo(
  src: CanvasImageSource & { width: number; height: number },
  o: FireOpts,
): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const lvl = o.stage ?? 4;
  if (lvl >= 1) recolorCloak(d, w, h, o.cloakPalette ?? 'red-white');

  const sleep = !!o.sleep;
  const f = o.frame % 4; // body frame (walking and breathing): defines the body and the anchors
  // ph: fire flicker phase (0 to 7). It runs on its own, even standing still, so the flame vibrates without moving the body.
  const ph = o.tick ?? f;
  const intensity = o.intensity ?? 'high';

  const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h;
  const at = (x: number, y: number): Px => {
    if (!inside(x, y)) return [0, 0, 0, 0];
    const i = (y * w + x) * 4;
    return [d[i], d[i + 1], d[i + 2], d[i + 3]];
  };
  const put: Put = (fx, fy, c) => {
    const x = Math.round(fx);
    const y = Math.round(fy);
    if (!inside(x, y)) return;
    const i = (y * w + x) * 4;
    d[i] = (c >> 16) & 255;
    d[i + 1] = (c >> 8) & 255;
    d[i + 2] = c & 255;
    d[i + 3] = 255;
  };
  const putIfEmpty: PutIfEmpty = (fx, fy, c) => {
    const x = Math.round(fx);
    const y = Math.round(fy);
    if (inside(x, y) && at(x, y)[3] < 40) put(x, y, c);
  };

  // ------------------------------------------------ anchors
  const bob = sleep ? 0 : [0, 1.2, 0, -1.2][f];
  const cx = TILE / 2;
  const cy = TILE / 2 + 1 + bob + (sleep ? 1.5 : 0) + HEAD_ROOM;
  const wave = sleep ? 0 : Math.sin((f * Math.PI) / 2) * 2;

  const hatX = o.dir === 'side' ? cx + 2 : cx;
  let wandX: number;
  let wandY: number;
  if (o.dir === 'side') {
    wandX = cx + (sleep ? 15 : 16) + wave;
    wandY = cy - (sleep ? 6 : 12);
  } else if (o.dir === 'up') {
    wandX = cx + (sleep ? 13.5 : 14) + wave * 0.5;
    wandY = cy - (sleep ? 3 : 11);
  } else {
    wandX = cx + (sleep ? 14 : 14.5) + wave * 0.5;
    wandY = cy - (sleep ? 3 : 11);
  }

  // ------------------------------------------------ hat top
  let tipY = -1;
  for (let y = 0; y < Math.floor(cy - 14) && tipY < 0; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = at(x, y);
      if (a > 128 && isRedCloak(r, g, b)) {
        tipY = y;
        break;
      }
    }
  }

  // ------------------------------------------------ hat rows (before the repaint)
  const hatBottom = Math.round(cy - 14);
  type HatRow = { y: number; xs: number[] };
  const hatRows: HatRow[] = [];
  for (let y = Math.max(0, tipY); y <= hatBottom && y < h; y++) {
    const xs: number[] = [];
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = at(x, y);
      if (a > 128 && isRedCloak(r, g, b)) xs.push(x);
    }
    if (xs.length > 0) hatRows.push({ y, xs });
  }
  let hatCenterX = Math.round(hatX);
  if (hatRows.length > 0) {
    let sumX = 0;
    let count = 0;
    for (const { xs } of hatRows) for (const x of xs) { sumX += x; count++; }
    if (count > 0) hatCenterX = Math.round(sumX / count);
  }

  // ------------------------------------------------ THE HAT BECOMES A FLAME
  const totalHatRows = hatRows.length;
  if (totalHatRows > 0 && !sleep && lvl >= 2) {
    for (let i = 0; i < totalHatRows; i++) {
      const { y, xs } = hatRows[i];
      const t = (totalHatRows - 1 - i) / Math.max(1, totalHatRows - 1);
      const wobble = (y + ph) % 3 === 0 ? 0.06 : 0;
      let c: number;
      if (t + wobble < 0.22) c = FIRE.dark;
      else if (t + wobble < 0.52) c = FIRE.mid;
      else if (t + wobble < 0.82) c = FIRE.light;
      else c = FIRE.white;
      for (const x of xs) put(x, y, c);
    }
  } else if (totalHatRows > 0 && lvl >= 2) {
    for (const { y, xs } of hatRows) {
      const c = (y + ph) % 3 === 0 ? FIRE.dark : FIRE.ash;
      for (const x of xs) put(x, y, c);
    }
  }

  // ------------------------------------------------ hat tip (wavy tongue)
  let flameTipY = tipY;
  if (!sleep && tipY >= 0 && totalHatRows > 0 && lvl >= 2) {
    const wob = WOBBLE[ph];
    putIfEmpty(hatCenterX, tipY - 1, FIRE.white);
    putIfEmpty(hatCenterX + wob, tipY - 2, FIRE.light);
    putIfEmpty(hatCenterX + wob, tipY - 3, FIRE.white);
    if (intensity !== 'low') {
      putIfEmpty(hatCenterX - wob, tipY - 4, FIRE.light);
      putIfEmpty(hatCenterX - 1, tipY, FIRE.light);
      putIfEmpty(hatCenterX + 1, tipY, FIRE.light);
    }
    flameTipY = tipY - 4;
  }

  // ------------------------------------------------ side chimneys of the hat
  if (!sleep && totalHatRows > 3 && intensity !== 'low' && lvl >= 2) {
    const spots: Array<[number, number]> = [
      [Math.floor(totalHatRows * 0.15), 0],
      [Math.floor(totalHatRows * 0.35), 2],
      [Math.floor(totalHatRows * 0.55), 1],
    ];
    for (const [rowIdx, phase] of spots) {
      if (rowIdx >= totalHatRows) continue;
      const row = hatRows[rowIdx];
      const leftX = row.xs[0];
      const rightX = row.xs[row.xs.length - 1];
      const w1 = WOBBLE[(ph + phase) % 4];
      const w2 = WOBBLE[(ph + phase + 2) % 4];
      putIfEmpty(leftX - 1, row.y, FIRE.mid);
      putIfEmpty(leftX - 1, row.y - 1 + w1, FIRE.light);
      putIfEmpty(rightX + 1, row.y, FIRE.mid);
      putIfEmpty(rightX + 1, row.y - 1 + w2, FIRE.light);
    }
  }

  // ------------------------------------------------ hat brim: dark ember
  if (lvl >= 2) for (let y = Math.floor(cy - 13.5); y <= Math.ceil(cy - 9.5); y++) {
    for (let x = hatX - 7; x <= hatX + 7; x++) {
      const [r, g, b, a] = at(x, y);
      if (a > 128 && isWhiteDetail(r, g, b)) {
        put(x, y, sleep ? FIRE.ash : (x + ph) % 2 === 0 ? FIRE.dark : FIRE.mid);
      } else if (a > 128 && isYellowDetail(r, g, b)) {
        put(x, y, sleep ? FIRE.ash : FIRE.dark);
      }
    }
  }

  // ------------------------------------------------ ears: ember edge
  const ears = o.dir === 'side' ? [cx - 1] : [cx - 6.5, cx + 6.5];
  const earTop = Math.floor(cy - 16 - 14);
  const earBottom = Math.floor(cy - 17);
  const ember: Array<[number, number, number]> = [];
  for (const ex of ears) {
    for (let y = earTop; y <= earBottom; y++) {
      for (let x = Math.floor(ex - 3); x <= Math.ceil(ex + 3); x++) {
        const [r, g, b, a] = at(x, y);
        if (a < 128 || !isFur(r, g, b)) continue;
        const edge = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => {
          const [nr, ng, nb, na] = at(x + dx, y + dy);
          return na < 40 || isOutline(nr, ng, nb, na);
        });
        if (edge) ember.push([x, y, (x + y + ph) % 2 === 0 && !sleep ? FIRE.light : FIRE.dark]);
      }
    }
  }
  if (lvl >= 3) for (const [x, y, c] of ember) put(x, y, c);

  if (!sleep && intensity !== 'low' && lvl >= 3) {
    for (const ex of ears) {
      let etipY = -1;
      for (let y = 0; y < Math.floor(cy - 18); y++) {
        for (let x = Math.floor(ex - 2); x <= Math.ceil(ex + 2); x++) {
          const [r, g, b, a] = at(x, y);
          if (a > 128 && isFur(r, g, b)) { etipY = y; break; }
        }
        if (etipY >= 0) break;
      }
      if (etipY >= 0) flameTongue(put, putIfEmpty, Math.round(ex), etipY - 1, 3, ph, false);
    }
  }

  // ------------------------------------------------ olhos
  if (!sleep && lvl >= 2) {
    const eyes: Array<[number, number]> = o.dir === 'down'
      ? [[cx - 3.5, cy - 11], [cx + 3.5, cy - 11]]
      : o.dir === 'side' ? [[cx + 4.5, cy - 11]] : [];
    for (const [ex, ey] of eyes) {
      for (let y = Math.floor(ey - 3); y <= Math.ceil(ey + 3); y++) {
        for (let x = Math.floor(ex - 3); x <= Math.ceil(ex + 3); x++) {
          const [r, g, b, a] = at(x, y);
          if (a > 128 && r > 200 && g > 200 && b > 200) put(x, y, FIRE.eye);
        }
      }
      put(ex, ey, FIRE.eye);
      if (intensity === 'high') put(ex - 0.4, ey - 0.4, FIRE.white);
    }
  }

  // ------------------------------------------------ flames at the cloak's collar
  let mantleTop = h;
  for (let y = Math.floor(cy - 6); y < h - 4; y++) {
    let found = false;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = at(x, y);
      if (a > 128 && isRedCloak(r, g, b)) { found = true; break; }
    }
    if (found) { mantleTop = y; break; }
  }
  if (!sleep && intensity !== 'low' && mantleTop < h && lvl >= 3) {
    let mL = -1;
    let mR = -1;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = at(x, mantleTop);
      if (a > 128 && isRedCloak(r, g, b)) { if (mL < 0) mL = x; mR = x; }
    }
    if (mL >= 0) {
      if (mL === mR) {
        flameTongue(put, putIfEmpty, mL, mantleTop - 1, 4, ph, false);
      } else {
        flameTongue(put, putIfEmpty, mL, mantleTop - 1, 4, (ph + 1) % 4, false);
        flameTongue(put, putIfEmpty, mR, mantleTop - 1, 4, (ph + 2) % 4, false);
        if (intensity === 'high' && mR - mL > 8) {
          flameTongue(put, putIfEmpty, mL + 2, mantleTop, 3, (ph + 3) % 4, false);
          flameTongue(put, putIfEmpty, mR - 2, mantleTop, 3, ph, false);
        }
      }
    }
  }

  // ------------------------------------------------ CLOAK HEM + FLAME PATTERN (Hokage)
  const hem: Array<[number, number]> = [];
  for (let x = 0; x < w; x++) {
    for (let y = h - 3; y >= Math.floor(cy + 9); y--) {
      const [r, g, b, a] = at(x, y);
      if (a > 128 && (isRedCloak(r, g, b) || isWhiteDetail(r, g, b) || isYellowDetail(r, g, b))) {
        hem.push([x, y]);
        break;
      }
    }
  }

  if (hem.length > 0 && lvl >= 3) {
    // Hem base (ember)
    for (const [x, y] of hem) {
      put(x, y, sleep ? FIRE.ash : (x + ph) % 3 === 0 ? FIRE.mid : FIRE.dark);
    }

    if (!sleep) {
      // Row of dark ember (base of the flames)
      for (const [x, y] of hem) put(x, y - 1, FIRE.dark);

      // FLAME PATTERN on the cloak: 3-5 tongues alternating height
      const numFlames = intensity === 'high' ? 5 : intensity === 'medium' ? 4 : 3;
      const flameW = Math.max(3, Math.floor(hem.length / numFlames));

      for (let fi = 0; fi < numFlames; fi++) {
        const centerIdx = Math.floor(flameW * (fi + 0.5));
        if (centerIdx >= hem.length) break;

        const [px, py] = hem[centerIdx];
        const tall = intensity === 'low' ? false : fi % 2 === 0;
        const wob = WOBBLE[(ph + fi) % 4];

        // Base larga (3 px)
        put(px - 1, py - 1, FIRE.dark);
        put(px, py - 1, FIRE.mid);
        put(px + 1, py - 1, FIRE.dark);
        // Corpo
        put(px, py - 2, FIRE.light);
        // Tip (only on the tall ones and outside low)
        if (tall) put(px + wob, py - 3, FIRE.white);
      }

      // Flames on the side tips of the cloak
      const [lx, ly] = hem[0];
      const [rx, ry] = hem[hem.length - 1];
      flameTongue(put, putIfEmpty, lx - 1, ly - 1, 3, (ph + 1) % 4, false);
      flameTongue(put, putIfEmpty, rx + 1, ry - 1, 3, (ph + 2) % 4, false);

      // Sparks below the hem
      if (intensity === 'high') {
        for (let i = 0; i < hem.length; i += 3) {
          const [x, y] = hem[i];
          putIfEmpty(x, y + 1, FIRE.mid);
          putIfEmpty(x, y + 2, FIRE.ash);
        }
      }
    }
  }

  // ------------------------------------------------ wand: 3x5 flame + spark
  const baseY = Math.round(wandY - 4);
  const wx = Math.round(wandX);
  if (lvl < 2) {
    // no flaming wand before stage 2
  } else if (sleep) {
    putIfEmpty(wx, baseY, FIRE.dark);
    if (ph === 0) putIfEmpty(wx, baseY - 1, FIRE.mid);
  } else {
    put(wx - 1, baseY, FIRE.dark);
    put(wx, baseY, FIRE.mid);
    put(wx + 1, baseY, FIRE.dark);
    put(wx - 1, baseY - 1, FIRE.mid);
    put(wx, baseY - 1, FIRE.light);
    put(wx + 1, baseY - 1, FIRE.mid);
    const wob = WOBBLE[ph];
    put(wx + wob, baseY - 2, FIRE.light);
    put(wx + wob, baseY - 3, FIRE.white);
    if (intensity === 'high') {
      if (ph % 2 === 0) putIfEmpty(wx + 2, baseY - 2, FIRE.light);
      else putIfEmpty(wx - 2, baseY - 1, FIRE.mid);
    }
  }

  // ------------------------------------------------ feet: embers
  const lx = cx - (o.dir === 'side' ? 8 : 11);
  const rx = cx + (o.dir === 'side' ? 9 : 11);
  if (lvl < 3) {
    // no embers at the feet before stage 3
  } else if (sleep) {
    putIfEmpty(lx, 49, FIRE.dark);
    putIfEmpty(rx, 48, FIRE.dark);
  } else {
    putIfEmpty(lx - (ph % 2), 48, FIRE.white);
    putIfEmpty(lx + 1, 49, FIRE.mid);
    putIfEmpty(lx - 1, 49, FIRE.ash);
    putIfEmpty(rx, 48, ph % 2 === 0 ? FIRE.white : FIRE.mid);
    putIfEmpty(rx + 1, 47, ph % 2 === 0 ? FIRE.mid : FIRE.light);
    putIfEmpty(rx + 1, 48, FIRE.ash);
  }

  // ------------------------------------------------ MANY SCATTERED SPARKS
  if (!sleep && intensity !== 'low' && lvl >= 4) {
    const sparkColors = [FIRE.white, FIRE.light, FIRE.mid, FIRE.dark];

    // --- Hat: 5 rising sparks ---
    const hatSparks: Array<[number, number]> = [
      [-10, 0], [8, 0], [-5, -1], [4, -1], [0, 2],
      [-13, -3], [12, -4], [-7, -6], [7, -7], [0, -9],
    ];
    for (let i = 0; i < hatSparks.length; i++) {
      const [dx, dy] = hatSparks[i];
      const phase = (ph + i * 2) % 4;
      const spx = Math.round(cx + dx + WOBBLE[(ph + i) % 4]);
      const spy = flameTipY - 3 - phase * 2 + dy;
      if (spy < 1 || spy > 48) continue;
      putIfEmpty(spx, spy, sparkColors[phase]);
    }

    // --- Wand: 5 sparks falling from the wand ---
    for (let i = 0; i < 5; i++) {
      const phase = (ph + i + 1) % 4;
      const spx = Math.round(wandX + 2 + i - (ph % 2)) + WOBBLE[(ph + i) % 4];
      const spy = baseY - 5 - phase * 2 - i;
      if (spy < 1 || spy > 48) continue;
      putIfEmpty(spx, spy, sparkColors[phase]);
    }

    // --- Feet: 5 rising sparks ---
    for (let i = 0; i < 5; i++) {
      const phase = (ph + i + 2) % 4;
      const offX = [-9, 9, 0, -14, 14][i];
      const spx = Math.round(cx + offX + WOBBLE[(ph + i) % 4]);
      const spy = 46 - phase * 2 - i;
      if (spy < 38 || spy > 49) continue;
      putIfEmpty(spx, spy, sparkColors[phase]);
    }

    // --- Sides of the cloak: 2 sparks (high only) ---
    if (intensity === 'high' && mantleTop < h) {
      let mL = -1;
      let mR = -1;
      for (let x = 0; x < w; x++) {
        const [r, g, b, a] = at(x, mantleTop + 4);
        if (a > 128 && isRedCloak(r, g, b)) { if (mL < 0) mL = x; mR = x; }
      }
      if (mL >= 0) {
        const fl = ph % 4;
        putIfEmpty(mL - 2, mantleTop + 8 - fl, FIRE.light);
        putIfEmpty(mR + 2, mantleTop + 10 + fl, FIRE.mid);
      }
    }

    // --- Trail of embers when walking sideways ---
    if (o.dir === 'side' && ph > 0 && ph < 3) {
      const trailX = cx - 14 - ph * 2;
      putIfEmpty(trailX, 43 + (ph % 2), FIRE.mid);
      putIfEmpty(trailX - 1, 45 - (ph % 2), FIRE.dark);
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}
