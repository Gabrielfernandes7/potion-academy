// Drawing utilities for the Book of Roo (book.html): pixel art on a small canvas (W x H), scaled up without smoothing.
// Everything in whole blocks, no smooth gradient: the candle glow is made of stepped concentric discs, like the rest
// of the game (CLAUDE.md, "Estilo visual"). Canvas 2D only, no Phaser.
export const W = 200;
export const H = 150;

export type Ctx = CanvasRenderingContext2D;
export type Sprites = Record<string, HTMLCanvasElement>;

/** Book colors: ink, parchment, gold, wax, night. */
export const COR = {
  tinta: '#2a1a10', tintaSuave: '#5a3d22', parchment: '#e9d9b0', darkParchment: '#cdb07a',
  ouro: '#d9a441', lightGold: '#f0c674', cera: '#f3e6c4', chama: '#ffb84d', chamaClara: '#fff0b0',
  night0: '#0b1218', night1: '#101c26', night2: '#17283a', brick: '#3a241a', lightBrick: '#563626',
  madeira: '#5a3a22', madeiraClara: '#7a5230', green: '#3fa58f', red: '#8f2d1f',
} as const;

/** The colors of a soap bubble's film (the same as Water Roo and the birth scene). */
export const IRIS: readonly string[] = ['#ffa8e0', '#fff1a0', '#9ff0ff', '#c9b0ff', '#a8ffd0'];

export function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string, alpha = 1): void {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  c.globalAlpha = 1;
}

/** A disc in pixels (rows of rectangles), without smoothing. */
export function disc(c: Ctx, cx: number, cy: number, r: number, color: string, alpha = 1): void {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  if (r <= 2) {
    // tiny discs (heads, points of light) are squares: the math of a radius 1 or 2 disc draws a "+", which
    // looks like a cross, and the game puts a cross on no figure at all (CLAUDE.md, "Respeito à fé")
    const side = Math.max(2, r * 2);
    c.fillRect(Math.round(cx - side / 2), Math.round(cy - side / 2), side, side);
    c.globalAlpha = 1;
    return;
  }
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    c.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
  }
  c.globalAlpha = 1;
}

/** Stepped light glow: `steps` concentric discs, each fainter, added together. */
export function brilho(c: Ctx, cx: number, cy: number, r: number, color: string, strength = 0.16, passos = 4): void {
  for (let i = 0; i < passos; i++) disc(c, cx, cy, Math.round(r * (1 - i / passos)), color, strength);
}

/** Seeded pseudo-random generator (mulberry32): the starry sky is always the same. */
export function roll(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Horizontal color bands (sky or wall in pixel steps): `colors` from top to bottom between y0 and y1. */
export function faixas(c: Ctx, y0: number, y1: number, cores: readonly string[]): void {
  const h = (y1 - y0) / cores.length;
  cores.forEach((cor, i) => rect(c, 0, y0 + i * h, W, h + 1, cor));
}

export function stars(c: Ctx, t: number, seed: number, n: number, yMax: number): void {
  const r = roll(seed);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * W);
    const y = Math.floor(r() * yMax);
    const stage = r() * 6.28;
    const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + stage));
    rect(c, x, y, 1, 1, '#fff6d8', a);
    if (r() < 0.12) { rect(c, x - 1, y, 3, 1, '#fff6d8', a * 0.5); rect(c, x, y - 1, 1, 3, '#fff6d8', a * 0.5); }
  }
}

/** A candle flame: three flickering rectangles, plus the glow around. (x, y) = the wick tip. */
export function candleFlame(c: Ctx, x: number, y: number, t: number, scale = 1, light = true): void {
  const tremor = Math.sin(t * 9 + x * 1.7) + Math.sin(t * 13.3 + x);
  const sway = Math.round(tremor * 0.5);
  const alto = Math.round((5 + Math.sin(t * 7 + x) * 0.8) * scale);
  if (light) brilho(c, x, y - 2, Math.round(26 * scale), COR.chama, 0.07 + 0.015 * tremor, 5);
  rect(c, x - 1 + sway, y - alto, 3, alto, '#e0702a');
  rect(c, x - 1 + sway * 0.5, y - alto + 1, 2, alto - 1, COR.chama);
  rect(c, x + sway * 0.4, y - alto + 2, 1, Math.max(1, alto - 3), COR.chamaClara);
  rect(c, x, y, 1, 1, '#2a1a10');
}

/** A whole candle: the wax stub with the flame. (x, y) = the candle's foot. */
export function vela(c: Ctx, x: number, y: number, t: number, height = 10, scale = 1): void {
  rect(c, x - 2, y - height, 5, height, COR.cera);
  rect(c, x - 2, y - height, 1, height, '#fffbe8');
  rect(c, x + 2, y - height, 1, height, '#c9b88a');
  rect(c, x - 3, y, 7, 1, '#7a5a30'); // o pires
  rect(c, x - 1, y - height - 1, 1, 1, COR.tinta);
  candleFlame(c, x, y - height - 1, t, scale);
}

/** Draws a game sprite at (x, y) (top left corner), at an integer scale, without smoothing. */
export function sprite(c: Ctx, img: HTMLCanvasElement | undefined, x: number, y: number, scale = 1, mirror = false): void {
  if (!img) return;
  c.imageSmoothingEnabled = false;
  const w = img.width * scale;
  const h = img.height * scale;
  if (mirror) {
    c.save();
    c.translate(Math.round(x + w), Math.round(y));
    c.scale(-1, 1);
    c.drawImage(img, 0, 0, w, h);
    c.restore();
  } else {
    c.drawImage(img, Math.round(x), Math.round(y), w, h);
  }
}

/**
 * An iridescent soap bubble in pixels: the ring changes color with angle and time, the core gets a very
 * light film and there are two highlights. (cx, cy) = the center, r = the radius.
 */
export function bolha(c: Ctx, cx: number, cy: number, r: number, t: number): void {
  disc(c, cx, cy, r, '#dff6ff', 0.1);
  const passos = Math.max(24, Math.round(r * 7));
  for (let i = 0; i < passos; i++) {
    const a = (i / passos) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r);
    const cor = IRIS[(Math.floor((a / (Math.PI * 2)) * 10) + Math.floor(t * 3)) % IRIS.length];
    rect(c, x, y, 2, 2, cor, 0.95);
  }
  // colored films slowly turning inside
  for (let k = 0; k < 3; k++) {
    const a = t * 0.9 + k * 2.1;
    disc(c, cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, Math.max(2, Math.round(r * 0.3)), IRIS[(k * 2 + Math.floor(t * 2)) % IRIS.length], 0.12);
  }
  rect(c, cx - r * 0.55, cy - r * 0.62, 4, 2, '#ffffff', 0.95);
  rect(c, cx - r * 0.55, cy - r * 0.62 + 2, 2, 3, '#ffffff', 0.8);
  rect(c, cx + r * 0.4, cy + r * 0.38, 3, 2, '#ffffff', 0.7);
}

/** An ink frame around the engraving (two lines and the four corner pieces), as in manuscripts. */
export function pageBorder(c: Ctx): void {
  c.strokeStyle = COR.tinta;
  c.lineWidth = 1;
  c.strokeRect(0.5, 0.5, W - 1, H - 1);
  c.strokeStyle = COR.ouro;
  c.strokeRect(3.5, 3.5, W - 7, H - 7);
  for (const [x, y] of [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]]) rect(c, x - 1, y - 1, 3, 3, COR.red);
}

/** A cloud of rising dots (steam, flour dust, sparks): `n` particles, deterministic in time. */
export function rising(c: Ctx, x: number, y: number, t: number, n: number, height: number, cor: string, width = 6, ciclo = 3): void {
  const r = roll(Math.round(x * 31 + y));
  for (let i = 0; i < n; i++) {
    const stage = (t / ciclo + r()) % 1;
    const px = x + (r() - 0.5) * width + Math.sin(stage * 6 + i) * 1.5;
    const py = y - stage * height;
    rect(c, px, py, 1, 1, cor, 0.85 * (1 - stage));
  }
}
