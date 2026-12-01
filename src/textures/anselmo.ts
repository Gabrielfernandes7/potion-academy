// Friar Anselmo, monk of the Monastery of Saint Thomas. 40 x 50 grid, like Roo.
//
// Look: a kind old man. Earth-brown habit with the hood lowered over the shoulders, tonsure
// (bald head with white locks at the temples), white eyebrows and beard, rosy
// cheeks, a wooden cross on the chest, a knotted cord, joined hands and sandals.
//
// We draw only the right side (x >= 20) in the front view; the engine mirrors it to the left.
// That is why translucent shapes stay away from the axis (x = 20), so the alpha is not added twice.
// Poses:  'front_0/1' (front; 1 breathes, the head and hood rise 1 px), 'back' (from behind),
//         'side' (profile, no mirror) and 'retrato' (front at 4x, vector, for the cards).
import Phaser from 'phaser';

type Gfx = Phaser.GameObjects.Graphics;
type Pt = readonly [number, number];

type ColorKey =
  | 'habito' | 'habitoSombra' | 'capuz' | 'cordao' | 'pele' | 'peleSombra' | 'barba' | 'barbaSombra'
  | 'sombra' | 'contorno' | 'rim' | 'cruz' | 'boca' | 'bochecha' | 'sandalia' | 'brilho';

// Warm colors light enough not to disappear on the garden's dark floor.
export const ANSELMO_COLOR: Record<ColorKey, number> = {
  habito: 0x7a5538,
  habitoSombra: 0x45301f,
  capuz: 0x8c6341,
  cordao: 0xe0c27c,
  pele: 0xe6b08c,
  peleSombra: 0xc98a66,
  barba: 0xf6f1e6,
  barbaSombra: 0xc9c1b0,
  sombra: 0x17110d,
  contorno: 0x24160e,
  rim: 0xc9a06f,
  cruz: 0xb9833f,
  boca: 0xa9473f,
  bochecha: 0xe98d83,
  sandalia: 0x4a3322,
  brilho: 0xfff3dc,
};

// `top`: the shape rises with the breathing (head, hood and beard).
interface Common { c: ColorKey; a?: number; top?: boolean }
type Shape =
  | (Common & { t: 'poly'; pts: Pt[] })
  | (Common & { t: 'line'; pts: Pt[]; w: number })
  | (Common & { t: 'ell'; x: number; y: number; w: number; h: number; stroke?: number })
  | (Common & { t: 'circ'; x: number; y: number; r: number });

// Front view, right half.
const FRONT: Shape[] = [
  { t: 'ell', x: 27, y: 46.5, w: 15, h: 4, c: 'sombra', a: 0.35 },

  // sandals (they show under the hem of the habit)
  { t: 'ell', x: 24.5, y: 47, w: 6.5, h: 3, c: 'sandalia' },
  { t: 'ell', x: 24.5, y: 47, w: 6.5, h: 3, c: 'contorno', stroke: 0.7 },

  // habit, bell-shaped, with a thin highlight on the shoulder and folds
  { t: 'poly', pts: [[20, 19], [26, 19.5], [29.5, 24], [31.5, 34], [34, 46], [20, 46]], c: 'habito' },
  { t: 'poly', pts: [[29.5, 24], [31.5, 34], [34, 46], [31, 46], [28.5, 33]], c: 'habitoSombra', a: 0.55 },
  { t: 'line', pts: [[25.5, 37], [26.5, 46]], c: 'habitoSombra', w: 1, a: 0.6 },
  { t: 'line', pts: [[22, 40], [22.5, 46]], c: 'habitoSombra', w: 1, a: 0.5 },
  { t: 'line', pts: [[20, 19], [26, 19.5], [29.5, 24]], c: 'rim', w: 1, a: 0.85 },
  { t: 'line', pts: [[20, 19], [26, 19.5], [29.5, 24], [31.5, 34], [34, 46], [20, 46]], c: 'contorno', w: 1 },

  // lowered hood: a thick collar around the neck
  { t: 'poly', pts: [[20, 17.5], [27, 18], [31, 22.5], [30, 27], [25, 27.5], [20, 28]], c: 'capuz', top: true },
  { t: 'line', pts: [[20, 17.5], [27, 18], [31, 22.5]], c: 'rim', w: 1, a: 0.85, top: true },
  { t: 'line', pts: [[20, 17.5], [27, 18], [31, 22.5], [30, 27], [25, 27.5], [20, 28]], c: 'contorno', w: 1, top: true },
  { t: 'line', pts: [[27, 21], [28, 25]], c: 'habitoSombra', w: 1, a: 0.5, top: true },

  // belt cord, with a knot and ends
  { t: 'line', pts: [[20, 33], [31, 33]], c: 'cordao', w: 1.2 },
  { t: 'circ', x: 24, y: 33, r: 1.6, c: 'cordao' },
  { t: 'line', pts: [[24, 33], [24.5, 41]], c: 'cordao', w: 1.1 },
  { t: 'circ', x: 24.5, y: 41.5, r: 1.2, c: 'cordao' },
  { t: 'line', pts: [[26, 33], [27.5, 39]], c: 'cordao', w: 1.1 },
  { t: 'circ', x: 27.5, y: 39.5, r: 1.1, c: 'cordao' },

  // wooden cross on the chest, hanging from a cord
  { t: 'line', pts: [[24, 24], [20.8, 28.5]], c: 'cordao', w: 0.8 },
  { t: 'ell', x: 20, y: 31, w: 1.8, h: 5.5, c: 'cruz' },
  { t: 'ell', x: 20, y: 30, w: 5, h: 1.6, c: 'cruz' },

  // wide sleeves and joined hands
  { t: 'poly', pts: [[28, 25], [31, 31], [30.5, 36], [25, 36.5], [23, 33], [25, 29]], c: 'habito' },
  { t: 'poly', pts: [[28, 25], [31, 31], [30.5, 36], [29, 36], [28.5, 31]], c: 'habitoSombra', a: 0.5 },
  { t: 'line', pts: [[28, 25], [31, 31], [30.5, 36], [25, 36.5], [23, 33]], c: 'contorno', w: 1 },
  { t: 'ell', x: 20, y: 35.5, w: 8, h: 4.5, c: 'pele' },
  { t: 'ell', x: 20, y: 35.5, w: 8, h: 4.5, c: 'contorno', stroke: 0.8 },
  { t: 'line', pts: [[20, 33.5], [20, 37.5]], c: 'peleSombra', w: 0.8 },

  // head: ear, skin, tonsure
  { t: 'ell', x: 27.8, y: 14, w: 3, h: 4.2, c: 'pele', top: true },
  { t: 'ell', x: 20, y: 12.5, w: 15.5, h: 16.5, c: 'pele', top: true },
  { t: 'ell', x: 20, y: 12.5, w: 15.5, h: 16.5, c: 'contorno', stroke: 0.9, top: true },
  { t: 'ell', x: 23.2, y: 6.8, w: 5, h: 2.4, c: 'brilho', a: 0.5, top: true }, // reflection on the bald head
  // white locks at the temples (the tonsure's crown of hair)
  { t: 'poly', pts: [[27.6, 17], [28.2, 11.5], [26.6, 7.4], [24.8, 6.8], [26, 10.5], [25.6, 15.5]], c: 'barba', top: true },
  { t: 'line', pts: [[28.2, 11.5], [26.6, 7.4], [24.8, 6.8]], c: 'contorno', w: 0.8, a: 0.8, top: true },

  // face: thick eyebrow, eye with a glint, round nose, cheek
  { t: 'line', pts: [[21.6, 10], [25.8, 10.8]], c: 'barba', w: 2, top: true },
  { t: 'line', pts: [[21.6, 10.8], [25.8, 11.6]], c: 'barbaSombra', w: 0.7, a: 0.7, top: true },
  { t: 'ell', x: 24, y: 12.6, w: 2.4, h: 2.6, c: 'contorno', top: true },
  { t: 'circ', x: 24.5, y: 11.9, r: 0.6, c: 'brilho', top: true },
  { t: 'ell', x: 20, y: 15.4, w: 3.4, h: 2.8, c: 'peleSombra', top: true },
  { t: 'circ', x: 25.2, y: 15.8, r: 1.8, c: 'bochecha', a: 0.55, top: true },

  // mustache and full beard, with a smiling mouth
  { t: 'poly', pts: [[20, 17.2], [26.5, 16.2], [28, 18.4], [24.5, 19.2], [20, 18.6]], c: 'barba', top: true },
  { t: 'poly', pts: [[20, 18], [27.5, 17.6], [28.2, 21], [26.5, 25], [23, 28.2], [20, 29]], c: 'barba', top: true },
  { t: 'line', pts: [[27.5, 17.6], [28.2, 21], [26.5, 25], [23, 28.2], [20, 29]], c: 'contorno', w: 0.9, top: true },
  { t: 'line', pts: [[24, 21], [23.6, 26]], c: 'barbaSombra', w: 0.8, a: 0.8, top: true },
  { t: 'ell', x: 20, y: 20, w: 3.2, h: 1.2, c: 'boca', top: true },
  { t: 'line', pts: [[22, 19.6], [22.8, 19.1]], c: 'boca', w: 0.7, top: true },
  { t: 'line', pts: [[20, 17.6], [24.5, 17.2]], c: 'barbaSombra', w: 0.7, a: 0.8, top: true },
];

// Back: lowered hood, nape with the ring of white hair, cord in the middle.
const COSTAS: Shape[] = [
  { t: 'ell', x: 27, y: 46.5, w: 15, h: 4, c: 'sombra', a: 0.35 },
  { t: 'ell', x: 24.5, y: 47, w: 6.5, h: 3, c: 'sandalia' },
  { t: 'poly', pts: [[20, 19], [26, 19.5], [29.5, 24], [31.5, 34], [34, 46], [20, 46]], c: 'habito' },
  { t: 'poly', pts: [[29.5, 24], [31.5, 34], [34, 46], [31, 46], [28.5, 33]], c: 'habitoSombra', a: 0.55 },
  { t: 'line', pts: [[25.5, 36], [26.5, 46]], c: 'habitoSombra', w: 1, a: 0.6 },
  { t: 'line', pts: [[20, 19], [26, 19.5], [29.5, 24]], c: 'rim', w: 1, a: 0.85 },
  { t: 'line', pts: [[20, 19], [26, 19.5], [29.5, 24], [31.5, 34], [34, 46], [20, 46]], c: 'contorno', w: 1 },
  { t: 'line', pts: [[20, 33], [31, 33]], c: 'cordao', w: 1.2 },
  { t: 'circ', x: 24, y: 33, r: 1.5, c: 'cordao' },
  // hood fallen on the back: a cloth pouch
  { t: 'poly', pts: [[20, 17.5], [27, 18], [31, 22], [31, 28], [27, 32], [20, 33]], c: 'capuz', top: true },
  { t: 'line', pts: [[20, 17.5], [27, 18], [31, 22]], c: 'rim', w: 1, a: 0.85, top: true },
  { t: 'line', pts: [[20, 17.5], [27, 18], [31, 22], [31, 28], [27, 32], [20, 33]], c: 'contorno', w: 1, top: true },
  { t: 'line', pts: [[24, 22], [26, 30]], c: 'habitoSombra', w: 1, a: 0.5, top: true },
  // head: bald crown and white hair around it
  { t: 'ell', x: 20, y: 12.5, w: 15.5, h: 16.5, c: 'barba', top: true },
  { t: 'ell', x: 20, y: 7.6, w: 9, h: 5.4, c: 'pele', top: true },
  { t: 'ell', x: 20, y: 12.5, w: 15.5, h: 16.5, c: 'contorno', stroke: 0.9, top: true },
  { t: 'ell', x: 22.6, y: 6.8, w: 4, h: 2, c: 'brilho', a: 0.5, top: true },
  { t: 'line', pts: [[24, 13], [25, 18]], c: 'barbaSombra', w: 0.8, a: 0.8, top: true },
  { t: 'ell', x: 27.8, y: 14, w: 3, h: 4.2, c: 'pele', top: true },
];

// Profile (facing right). Drawn whole, no mirror.
const SIDE: Shape[] = [
  { t: 'ell', x: 20, y: 46.5, w: 22, h: 4, c: 'sombra', a: 0.35 },
  // sandal pointing forward
  { t: 'ell', x: 25, y: 47, w: 8, h: 3, c: 'sandalia' },
  { t: 'poly', pts: [[14, 19], [24, 19.5], [27.5, 24], [29, 33], [31, 46], [10, 46], [9.5, 34], [11, 25]], c: 'habito' },
  { t: 'poly', pts: [[24, 25], [29, 33], [31, 46], [24, 46], [21, 32]], c: 'habitoSombra', a: 0.55 },
  { t: 'line', pts: [[17, 36], [17.5, 46]], c: 'habitoSombra', w: 1, a: 0.6 },
  { t: 'line', pts: [[14, 19], [24, 19.5], [27.5, 24]], c: 'rim', w: 1, a: 0.85 },
  { t: 'line', pts: [[14, 19], [24, 19.5], [27.5, 24], [29, 33], [31, 46], [10, 46], [9.5, 34], [11, 25], [14, 19]], c: 'contorno', w: 1 },
  { t: 'line', pts: [[10, 33], [29, 33]], c: 'cordao', w: 1.2 },
  { t: 'circ', x: 24, y: 33, r: 1.5, c: 'cordao' },
  { t: 'line', pts: [[24, 33], [24.5, 40]], c: 'cordao', w: 1.1 },
  { t: 'circ', x: 24.5, y: 40.5, r: 1.1, c: 'cordao' },
  // cross on the chest
  { t: 'ell', x: 26.4, y: 30, w: 1.6, h: 5, c: 'cruz' },
  { t: 'ell', x: 26.4, y: 29.2, w: 4, h: 1.5, c: 'cruz' },
  // lowered hood behind the neck
  { t: 'poly', pts: [[11, 19], [17, 17.5], [21, 19], [20, 27], [14, 31], [9.5, 27]], c: 'capuz', top: true },
  { t: 'line', pts: [[11, 19], [17, 17.5], [21, 19]], c: 'rim', w: 1, a: 0.85, top: true },
  { t: 'line', pts: [[11, 19], [17, 17.5], [21, 19], [20, 27], [14, 31], [9.5, 27]], c: 'contorno', w: 1, top: true },
  // sleeve and hand
  { t: 'ell', x: 25, y: 31, w: 6, h: 7, c: 'habito' },
  { t: 'ell', x: 25, y: 31, w: 6, h: 7, c: 'contorno', stroke: 0.8 },
  { t: 'ell', x: 27.5, y: 34.5, w: 4, h: 3.2, c: 'pele' },
  // head
  { t: 'ell', x: 23, y: 12.5, w: 12.5, h: 16, c: 'pele', top: true },
  { t: 'ell', x: 23, y: 12.5, w: 12.5, h: 16, c: 'contorno', stroke: 0.9, top: true },
  { t: 'ell', x: 24, y: 6.8, w: 5, h: 2.2, c: 'brilho', a: 0.5, top: true },
  { t: 'poly', pts: [[17.2, 16], [16.6, 11], [18.4, 7.6], [21, 6.8], [20, 11], [20.6, 15]], c: 'barba', top: true }, // lock at the back
  { t: 'ell', x: 28.6, y: 14.6, w: 3.6, h: 3.8, c: 'pele', top: true }, // nariz
  { t: 'ell', x: 28.6, y: 14.6, w: 3.6, h: 3.8, c: 'contorno', stroke: 0.7, top: true },
  { t: 'line', pts: [[24.2, 10.2], [28, 9.8]], c: 'barba', w: 2, top: true },
  { t: 'ell', x: 26.4, y: 12.4, w: 2.2, h: 2.6, c: 'contorno', top: true },
  { t: 'circ', x: 26.8, y: 11.7, r: 0.55, c: 'brilho', top: true },
  { t: 'circ', x: 24, y: 15.6, r: 1.7, c: 'bochecha', a: 0.55, top: true },
  // bigode e barba
  { t: 'poly', pts: [[22, 17.6], [28.6, 16.8], [30, 18.4], [26, 19.4], [22, 19]], c: 'barba', top: true },
  { t: 'poly', pts: [[21, 18.5], [28.4, 18], [29, 21.6], [26, 25.6], [22.6, 27.6], [20, 24]], c: 'barba', top: true },
  { t: 'line', pts: [[28.4, 18], [29, 21.6], [26, 25.6], [22.6, 27.6], [20, 24]], c: 'contorno', w: 0.9, top: true },
  { t: 'line', pts: [[25.4, 20.2], [27.8, 20]], c: 'boca', w: 1.1, top: true },
];

function drawShape(g: Gfx, s: Shape, o: { mirror: boolean; dy: number; k: number }): void {
  const { mirror, dy, k } = o;
  const mp = (p: Pt): Pt => [(mirror ? 40 - p[0] : p[0]) * k, (p[1] + dy) * k];
  const col = ANSELMO_COLOR[s.c];
  const a = s.a ?? 1;

  switch (s.t) {
    case 'poly':
    case 'line': {
      const pts = s.pts.map(mp);
      if (s.t === 'line') g.lineStyle(s.w * k, col, a); else g.fillStyle(col, a);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      if (s.t === 'poly') { g.closePath(); g.fillPath(); } else g.strokePath();
      break;
    }
    case 'ell': {
      const [x, y] = mp([s.x, s.y]);
      if (s.stroke) {
        g.lineStyle(s.stroke * k, col, a);
        g.strokeEllipse(x, y, s.w * k, s.h * k);
      } else {
        g.fillStyle(col, a);
        g.fillEllipse(x, y, s.w * k, s.h * k);
      }
      break;
    }
    case 'circ': {
      const [x, y] = mp([s.x, s.y]);
      g.fillStyle(col, a);
      g.fillCircle(x, y, s.r * k);
      break;
    }
  }
}

// Draws a list of shapes. `mirror` mirrors the right side; `topDy` shifts the `top` shapes
// (the breathing); `k` is the scale (1 = 40 x 50, 4 = portrait).
function drawPose(g: Gfx, shapes: Shape[], opts: { mirror: boolean; topDy?: number; k?: number }): void {
  g.clear();
  const k = opts.k ?? 1;
  const dyOf = (s: Shape): number => (s.top ? (opts.topDy ?? 0) : 0);
  // shape by shape (not one whole side at a time), to keep the layer order
  for (const s of shapes) {
    drawShape(g, s, { mirror: false, dy: dyOf(s), k });
    if (opts.mirror) drawShape(g, s, { mirror: true, dy: dyOf(s), k });
  }
}

export const ANSELMO_PORTRAIT_SCALE = 4;

export function drawAnselmoTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  const bake = (key: string, shapes: Shape[], opts: { mirror: boolean; topDy?: number; k?: number }): void => {
    drawPose(g, shapes, opts);
    const k = opts.k ?? 1;
    g.generateTexture(key, 40 * k, 50 * k);
  };
  bake('anselmo_front_0', FRONT, { mirror: true, topDy: 0 });
  bake('anselmo_front_1', FRONT, { mirror: true, topDy: -1 });
  bake('anselmo_back', COSTAS, { mirror: true });
  bake('anselmo_side', SIDE, { mirror: false });
  bake('anselmo_retrato', FRONT, { mirror: true, k: ANSELMO_PORTRAIT_SCALE });
  g.destroy();
}
