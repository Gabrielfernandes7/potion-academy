// Baby Roo inside the iridescent bubble (chapter "A bolha", docs/12-historia.md; GIFs in docs/img/).
// The same Roo as in the game (palette from roo.ts: orange fur, floppy ears with a light inside, purple hat and cloak with
// golden fittings, dark eyes, dark outline), only as a baby: big head, small body, tiny hat and cloak.
// Pixel art drawn in code, on a 112x112 canvas, in a loop of BUBBLE_FRAMES frames. Two poses:
//   'fetal'   : lying on the side, in the fetal position, sleeping (no hat)
//   'observe' : awake, looking around, with a little hand against the bubble's wall
// Canvas 2D only (no Phaser): runs in the game (textures roo_bubble_<pose>_<n>) and in the script that generates the GIFs.

export const BUBBLE_SIZE = 112;
export const BUBBLE_FRAMES = 16;
export type BubblePose = 'fetal' | 'observe';
export const BUBBLE_POSES: readonly BubblePose[] = ['fetal', 'observe'];

const C = BUBBLE_SIZE / 2;
const R = 46; // bubble radius

type Ctx = CanvasRenderingContext2D;

// Canvas factory: in the browser it uses the DOM; the GIF script injects Node's (setCanvasFactory).
let makeCanvas: (w: number, h: number) => HTMLCanvasElement = (w, h) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return cv;
};
export function setCanvasFactory(f: (w: number, h: number) => HTMLCanvasElement): void { makeCanvas = f; }

// Roo's palette (roo.ts)
const OUT = '#1c1410';
const FUR = '#ff9a3a';
const HEAD = '#ffa448';
const FUR_LIGHT = '#ffc070';
const FUR_DARK = '#d07020';
const EAR = '#e07820';
const EAR_IN = '#ffd8a0';
const EAR_TIP = '#c06018';
const EAR_BACK = '#b8601a'; // back ear, darker
const PINK = '#ff9eb5';
const CAPE_DEEP = '#240850';
const CREAM = '#ffe4b0';
const CREAM_DARK = '#f5c888';
const NOSE = '#5d3a28';
const BROW = '#c06018';
const FOOT = '#a85814';
const CAPE = '#4a148c';
const CAPE_LIGHT = '#7e3fd0';
const CAPE_DARK = '#2e0a5c';
const GOLD = '#ffd54f';
const GOLD_TRIM = '#d9a441';
const EYE = '#1a1a1a';

const rect = (c: Ctx, color: string, x: number, y: number, w = 1, h = 1): void => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

// Filled ellipse without smoothing (one row of pixels at a time).
function ellipse(c: Ctx, color: string, cx: number, cy: number, rx: number, ry: number): void {
  c.fillStyle = color;
  for (let dy = -Math.floor(ry); dy <= Math.floor(ry); dy++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))) + 0.5);
    c.fillRect(Math.round(cx) - half, Math.round(cy) + dy, half * 2 + 1, 1);
  }
}

// Shape with a 1 px outline, like the dark outline of the game's Roo.
function shape(c: Ctx, fill: string, cx: number, cy: number, rx: number, ry: number): void {
  ellipse(c, OUT, cx, cy, rx + 1, ry + 1);
  ellipse(c, fill, cx, cy, rx, ry);
}

// Witch hat: a purple cone with a crooked tip, a golden band on the brim and a little star at the tip.
function hat(c: Ctx, x: number, y: number, h: number, base: number, lean: number): void {
  for (let i = 0; i <= h; i++) {
    const w = Math.round(2 + (base - 2) * (i / h));
    const cx = x + Math.round(lean * (1 - i / h) * (1 - i / h));
    const yy = y + i;
    rect(c, OUT, cx - Math.floor(w / 2) - 1, yy, w + 2, 1);
    rect(c, CAPE, cx - Math.floor(w / 2), yy, w, 1);
    rect(c, CAPE_LIGHT, cx - Math.floor(w / 2) + 1, yy, Math.max(1, Math.floor(w / 4)), 1);
    rect(c, CAPE_DARK, cx + Math.floor(w / 2) - Math.floor(w / 5), yy, Math.max(1, Math.floor(w / 5)), 1);
  }
  // aba
  const by = y + h + 1;
  ellipse(c, OUT, x, by, Math.floor(base / 2) + 3, 3);
  ellipse(c, CAPE, x, by, Math.floor(base / 2) + 2, 2);
  rect(c, GOLD, x - Math.floor(base / 2) - 1, by - 1, base + 3, 1);
  rect(c, GOLD_TRIM, x - Math.floor(base / 2) - 1, by, base + 3, 1);
  // estrelinha
  const tx = x + lean;
  rect(c, GOLD, tx, y - 2, 1, 3);
  rect(c, GOLD, tx - 1, y - 1, 3, 1);
  rect(c, '#ffffff', tx, y - 1, 1, 1);
}

// Garras: dois pontinhos escuros.
const claws = (c: Ctx, x: number, y: number): void => { rect(c, OUT, x, y, 1, 2); rect(c, OUT, x + 2, y, 1, 2); };

// Capsule: a thick stroke with round ends, with the thickness varying along the path (ear tip, tail,
// body curve). Draws dense points, so the silhouette comes out continuous, without "beads". `fill` null only draws the outline.
type P = readonly [number, number];
function capsule(c: Ctx, color: string, path: readonly P[], radii: readonly number[], grow = 0): void {
  for (let i = 0; i < path.length; i++) {
    const [x0, y0] = path[i];
    const [x1, y1] = path[Math.min(i + 1, path.length - 1)];
    const r0 = radii[i], r1 = radii[Math.min(i + 1, radii.length - 1)];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      const r = r0 + (r1 - r0) * u + grow;
      ellipse(c, color, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, r);
    }
  }
}
// Piece with a dark 1 px outline (outline first, core after).
function part(c: Ctx, fill: string, path: readonly P[], radii: readonly number[]): void {
  capsule(c, OUT, path, radii, 1);
  capsule(c, fill, path, radii);
}

// ---------------------------------------------------------------- pose fetal
// A snuggled pup, shaped like a crescent moon open to the left: a big head in profile, a face with closed
// eyes, little paws by the chin, bent knees and small feet, the tail following the curve, floppy ears
// (one toward the back, the other resting by the head) and the purple cloak as a blanket on the back.
// Coordinates relative to the bubble center.
function drawFetal(c: Ctx, k: number): void {
  const t = k / BUBBLE_FRAMES;
  const bf = (1 - Math.cos(t * Math.PI * 2)) / 2; // slow breathing, 0 to 1, no jumps in the loop
  const hem = Math.round(bf); // the cloak rises and falls with the body
  const tip = Math.round(Math.sin(t * Math.PI * 2 + 1)); // ear tips, almost imperceptible

  // tail: goes around the body's curve underneath and up along the back
  part(c, FUR_DARK, [[6, 24], [17, 28], [26, 24], [29, 16]], [3.2, 3.2, 3, 2.6]);
  ellipse(c, FUR_LIGHT, 29, 15, 2, 2);

  // back ear: folded back, darker, round tip
  part(c, EAR_BACK, [[-2, -18], [5, -23], [12, -22 + tip], [17, -17 + tip]], [4.2, 4.2, 3.6, 3]);
  capsule(c, EAR, [[1, -20], [7, -22], [12, -21 + tip]], [2, 2, 1.6]);

  // knees and hind feet (small, overlapping)
  part(c, FOOT, [[-3, 15], [-10, 16]], [3, 2.8]);
  rect(c, OUT, -10, 14, 1, 4);

  // body: a thick arc, back on the right; light belly on the inside of the curve
  const body: P[] = [[4, -8], [12, -1], [14, 8], [9, 16], [0, 20]];
  const br = [9, 11, 11, 10, 8].map(r => r + bf * 1.2);
  part(c, FUR, body, br);
  capsule(c, FUR_LIGHT, [[8, -14], [16, -6]], [2, 2]); // highlight on the top of the back
  capsule(c, CREAM, [[3, 0], [6, 6], [5, 12]], [2.5, 3.8, 3]);

  // cloak-blanket over the back, with the golden hem on the inside
  const cape: P[] = [[8, -10], [16, -2], [18, 8], [13, 17 + hem]];
  capsule(c, OUT, cape, [6, 6.5, 6.5, 5.5], 1);
  capsule(c, CAPE, cape, [6, 6.5, 6.5, 5.5]);
  capsule(c, CAPE_LIGHT, [[10, -13], [17, -5]], [1.4, 1.4]);
  capsule(c, CAPE_DARK, [[22, 4], [20, 12], [14, 18 + hem]], [2, 2.4, 2]);
  for (const [x, y] of [[8, -4], [11, 0], [12, 4], [12, 8], [11, 12], [9, 15 + hem]] as const) {
    rect(c, GOLD, x, y + (y > 12 ? hem : 0), 1, 1);
    rect(c, GOLD_TRIM, x, y + 1 + (y > 12 ? hem : 0), 1, 1);
  }
  rect(c, GOLD, 4, -5, 3, 3); // golden clasp at the neck
  rect(c, '#ffffff', 4, -5, 1, 1);

  // front foot, with toes
  part(c, FOOT, [[-5, 20], [-12, 21]], [3, 2.6]);
  rect(c, OUT, -12, 20, 1, 3);
  rect(c, OUT, -9, 19, 1, 4);
  rect(c, FUR_LIGHT, -8, 18, 3, 1);

  // big head, tilted, resting on its side
  part(c, HEAD, [[-6, -10], [-5, -10]], [12, 12]);
  capsule(c, FUR_LIGHT, [[-12, -18], [-5, -19]], [1.8, 1.8]);
  rect(c, '#ffe2a8', -11, -20, 4, 1);
  // closed eyes (arcs) with lashes; a slight tilt of the head
  for (const [ex, ey] of [[-12, -8], [-2, -11]] as const) {
    rect(c, EYE, ex - 2, ey, 5, 1);
    rect(c, EYE, ex - 1, ey + 1, 3, 1);
    rect(c, EYE, ex - 3, ey - 1, 1, 1);
    rect(c, EYE, ex + 3, ey - 1, 1, 1);
    rect(c, BROW, ex - 2, ey - 4, 5, 1);
  }
  // small snout, nose and a little "w" mouth
  ellipse(c, CREAM, -8, -3, 5, 3);
  rect(c, NOSE, -10, -5, 4, 2);
  rect(c, '#ffffff', -9, -5, 1, 1);
  rect(c, OUT, -10, -2, 1, 1); rect(c, OUT, -8, -2, 1, 1); rect(c, OUT, -6, -2, 1, 1);
  rect(c, OUT, -9, -1, 1, 1); rect(c, OUT, -7, -1, 1, 1);
  // bochechas
  rect(c, PINK, -16, -4, 3, 2);
  rect(c, PINK, 3, -7, 3, 2);

  // front ear: rests by the head, hanging down the side of the face
  part(c, EAR, [[-12, -19], [-17, -15], [-19, -8]], [3.8, 3.6, 3]);
  capsule(c, EAR_IN, [[-13, -18], [-16, -14], [-17, -9]], [1.4, 1.4, 1.1]);
  rect(c, PINK, -16, -13, 1, 2);

  // little paws by the chin: two small hands separated by a line, with tiny fingers
  part(c, FUR, [[-11, 3 + hem]], [3.2]);
  part(c, FUR, [[-4, 4 + hem]], [3.2]);
  rect(c, OUT, -7, 1 + hem, 1, 6);
  for (const hx of [-13, -11, -6, -4]) rect(c, FUR_LIGHT, hx, 0 + hem + (hx > -8 ? 1 : 0), 1, 1);
}

// Floppy ear: starts at the top of the side of the head and hangs by the face, with the pink inside and the tip darker.
function droopEar(c: Ctx, x: number, y: number, side: -1 | 1, flick: number): void {
  const sx = x + side * 2;
  shape(c, EAR, x, y, 3, 3);                       // the root, at the top of the head
  shape(c, EAR, sx, y + 8 + flick, 4, 9);          // o corpo, pendendo
  ellipse(c, EAR_IN, sx - side, y + 8 + flick, 1, 6);
  ellipse(c, EAR_TIP, sx, y + 15 + flick, 3, 2);   // a ponta
}

// ---------------------------------------------------------------- pose observando
function drawObserve(c: Ctx, k: number): void {
  const t = k / BUBBLE_FRAMES;
  const breathe = Math.sin(t * Math.PI * 2) > 0.4 ? 1 : 0;
  const blink = k === 13;
  // where it looks: left, center, right, up
  const look: readonly (readonly [number, number])[] = [
    [-2, 0], [-2, 0], [-2, 0], [-1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [2, 0], [2, 0], [1, -1], [0, -2], [0, -2], [0, 0], [-1, 0], [-2, 0],
  ];
  const [lx, ly] = look[k];
  const hx = Math.round(lx / 2); // the head follows a little
  const earFlick = k === 5 || k === 6 ? 1 : 0;
  const handUp = k >= 6 && k <= 12; // hand against the bubble's wall

  // rabo
  shape(c, FUR_DARK, 70, 78, 8, 3);
  ellipse(c, FUR_LIGHT, 74, 76, 2, 1);

  // body and cloak: flaps on both sides, light belly in the middle
  shape(c, FUR, 48, 64, 12, 12 + breathe);
  ellipse(c, CAPE, 48, 66, 15, 11 + breathe);
  ellipse(c, CAPE_DARK, 62, 66, 2, 9 + breathe);
  ellipse(c, CAPE_LIGHT, 38, 62, 2, 5);
  ellipse(c, CAPE_LIGHT, 44, 58, 3, 1);
  ellipse(c, CAPE_DEEP, 48, 75 + breathe, 13, 1);
  ellipse(c, CAPE_DARK, 48, 57, 9, 2); // head shadow on the cloak
  ellipse(c, CREAM, 48, 66, 6, 8 + breathe);
  ellipse(c, CREAM_DARK, 48, 72 + breathe, 4, 2);
  for (let x = 34; x <= 62; x += 2) rect(c, x % 4 === 0 ? GOLD_TRIM : GOLD, x, 77 + breathe + (x % 4 === 0 ? 1 : 0), 1, 1);
  rect(c, OUT, 33, 76 + breathe, 1, 2);
  rect(c, OUT, 63, 76 + breathe, 1, 2);

  // feet
  for (const s of [-1, 1] as const) {
    shape(c, FOOT, 48 + s * 8, 82, 6, 3);
    claws(c, 48 + s * 8 - 1, 84);
  }

  // little round orange hands (the right one rises and touches the bubble)
  shape(c, FUR, 34, 70 + breathe, 4, 4);
  if (handUp) {
    shape(c, FUR, 65, 52, 4, 4); // palm pressed against the wall
    ellipse(c, FUR_LIGHT, 64, 50, 2, 1);
    rect(c, OUT, 67, 49, 1, 2);
  } else {
    shape(c, FUR, 62, 70 + breathe, 4, 4);
  }

  // big head
  shape(c, HEAD, 48 + hx, 42, 16, 13);
  ellipse(c, FUR_LIGHT, 42 + hx, 35, 7, 3);

  // floppy dog ears, one on each side of the face (they used to be tall and straight and read as a rabbit)
  for (const s of [-1, 1] as const) droopEar(c, 48 + hx + s * 16, 36, s, s === 1 ? earFlick : 0);

  // little hat, a bit sideways, with the golden band
  hat(c, 48 + hx + 2, 21, 9, 11, 3);

  // focinho
  ellipse(c, CREAM, 48 + hx + lx, 50 + (ly > 0 ? 1 : 0), 8, 5);
  ellipse(c, CREAM_DARK, 48 + hx + lx, 54, 5, 1);
  rect(c, NOSE, 46 + hx + lx, 47, 5, 3);
  rect(c, '#ffffff', 47 + hx + lx, 47, 1, 1);
  rect(c, OUT, 48 + hx + lx, 50, 1, 2);
  rect(c, OUT, 46 + hx + lx, 52, 2, 1);
  rect(c, OUT, 49 + hx + lx, 52, 2, 1);
  for (const s of [-1, 1] as const) rect(c, '#ff9eb5', 48 + hx + s * 12 - 1, 48, 3, 2);

  // band eyebrow and big, dark eyes with a glint (like the game's Roo)
  rect(c, BROW, 48 + hx - 14, 36, 29, 1);
  for (const s of [-1, 1] as const) {
    const ex = 48 + hx + s * 8;
    if (blink) {
      rect(c, EYE, ex - 3, 43, 7, 1);
      rect(c, EYE, ex - 2, 44, 5, 1);
      continue;
    }
    shape(c, EYE, ex, 42, 4, 5);
    ellipse(c, '#2b2b2b', ex + lx, 42 + ly, 3, 4);
    rect(c, '#ffffff', ex + lx - 2, 39 + ly, 2, 2);
    rect(c, '#ffffff', ex + lx + 1, 44 + ly, 1, 1);
  }
  // golden clasp of the cloak at the neck
  rect(c, GOLD, 47, 55, 3, 2);
  rect(c, '#ffffff', 47, 55, 1, 1);
}

// ---------------------------------------------------------------- a bolha
// Iridescent hue: turns with the angle, the distance and time (a full turn per loop).
const hueAt = (x: number, y: number, d: number, t: number): number =>
  (((Math.atan2(y, x) * 57.3 + 180 + d * 5 + t * 360) % 360) + 360) % 360;

function drawGlow(c: Ctx, k: number): void {
  const pulse = 0.5 + 0.5 * Math.sin((k / BUBBLE_FRAMES) * Math.PI * 2);
  for (let y = -C; y < C; y++) {
    for (let x = -C; x < C; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= R - 1 || d > R + 8) continue;
      const fall = 1 - (d - R + 1) / 9;
      const a = fall * fall * (0.25 + pulse * 0.25);
      c.fillStyle = `hsl(${hueAt(x, y, d, k / BUBBLE_FRAMES)} 90% 75% / ${a.toFixed(3)})`;
      c.fillRect(C + x, C + y, 1, 1);
    }
  }
}

function drawBubbleFront(c: Ctx, k: number): void {
  const t = k / BUBBLE_FRAMES;
  const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
  for (let y = -R; y <= R; y++) {
    for (let x = -R; x <= R; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d > R) continue;
      const hue = hueAt(x, y, d, t);
      const edge = R - d; // 0 at the edge
      if (edge < 2) c.fillStyle = `hsl(${hue} 92% 80% / 0.95)`;
      else if (edge < 4) c.fillStyle = `hsl(${hue} 85% 82% / ${(0.34 + pulse * 0.1).toFixed(2)})`;
      else if (edge < 8) c.fillStyle = `hsl(${hue} 80% 84% / ${(0.15 + pulse * 0.06).toFixed(2)})`;
      else c.fillStyle = `hsl(${hue} 70% 85% / 0.06)`;
      c.fillRect(C + x, C + y, 1, 1);
    }
  }
  // main highlight: an arc at the top left and dots
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * (1.05 + i * 0.04);
    rect(c, '#ffffff', C + Math.cos(a) * (R - 6), C + Math.sin(a) * (R - 6), 1, 1);
    if (i < 6) rect(c, '#ffffff', C + Math.cos(a) * (R - 7), C + Math.sin(a) * (R - 7), 1, 1);
  }
  rect(c, '#ffffff', C + 22, C + 26, 3, 3);
  rect(c, '#ffffffcc', C + 27, C + 20, 2, 2);
  // highlight running along the edge
  const ga = t * Math.PI * 2 - 1;
  for (let i = -5; i <= 5; i++) {
    const a = ga + i * 0.035;
    rect(c, i === 0 ? '#ffffff' : '#fff7d0', C + Math.cos(a) * (R - 1), C + Math.sin(a) * (R - 1), 1, 1);
  }
}

// 4-pointed star; `s` is the size (0 vanishes, 1 to 3 grows).
function star(c: Ctx, x: number, y: number, s: number): void {
  if (s <= 0) return;
  rect(c, '#ffffff', x, y, 1, 1);
  for (let i = 1; i <= s; i++) {
    const col = i === s ? '#fff1a8' : '#ffffff';
    rect(c, col, x + i, y); rect(c, col, x - i, y); rect(c, col, x, y + i); rect(c, col, x, y - i);
  }
}

const SPARKLES: ReadonlyArray<readonly [number, number, number]> = [
  // x, y, phase (in frames)
  [C - 30, C - 28, 0], [C + 32, C - 20, 3], [C + 20, C + 34, 6], [C - 34, C + 18, 9],
  [C - 6, C - 40, 12], [C + 40, C + 4, 14], [C - 20, C + 38, 5], [C + 8, C - 30, 10],
];

function drawSparkles(c: Ctx, k: number): void {
  for (const [x, y, phase] of SPARKLES) {
    const u = ((k - phase + BUBBLE_FRAMES) % BUBBLE_FRAMES) / BUBBLE_FRAMES; // 0 a 1
    const s = u < 0.5 ? Math.round(Math.sin(u * 2 * Math.PI) * 3) : 0;
    star(c, x, y, s);
  }
}

// Rim light: the silhouette's edge gets a tone from the frame (blue and pink on top, green and yellow below).
function rimLight(lc: Ctx, k: number): void {
  const img = lc.getImageData(0, 0, BUBBLE_SIZE, BUBBLE_SIZE);
  const d = img.data;
  const a = (x: number, y: number): number => (x < 0 || y < 0 || x >= BUBBLE_SIZE || y >= BUBBLE_SIZE ? 0 : d[(y * BUBBLE_SIZE + x) * 4 + 3] < 128 ? 0 : 255); // translucent shadows get no light
  const top = ['#a8d8ff', '#ffb8e8'];
  const bottom = ['#b8ffb8', '#fff0a0'];
  const out: Array<[number, number, string]> = [];
  for (let y = 0; y < BUBBLE_SIZE; y++) {
    for (let x = 0; x < BUBBLE_SIZE; x++) {
      if (a(x, y) === 0) continue;
      if (a(x, y - 1) === 0) out.push([x, y, top[((x >> 1) + (k >> 2)) % 2]]);
      else if (a(x, y + 1) === 0) out.push([x, y, bottom[((x >> 1) + (k >> 2)) % 2]]);
    }
  }
  for (const [x, y, col] of out) { lc.fillStyle = col; lc.globalAlpha = 0.75; lc.fillRect(x, y, 1, 1); }
  lc.globalAlpha = 1;
}

// Draws frame `k` (0 to BUBBLE_FRAMES-1) of the pose on a transparent 112x112 context.
export function drawRooBubbleFrame(c: Ctx, k: number, pose: BubblePose = 'fetal'): void {
  c.imageSmoothingEnabled = false;
  const bob = Math.round(Math.sin((k / BUBBLE_FRAMES) * Math.PI * 2) * 2);
  drawGlow(c, k);
  const layer = makeCanvas(BUBBLE_SIZE, BUBBLE_SIZE);
  const lc = layer.getContext('2d') as Ctx;
  lc.imageSmoothingEnabled = false;
  lc.save();
  // the baby floats: rises and falls inside the bubble. The fetal pose sits lower than the other, so it rises a little.
  if (pose === 'fetal') lc.translate(C - 4, C - 3 + bob);
  else lc.translate(C - 48, C - 48 + bob - 1);
  if (pose === 'fetal') drawFetal(lc, k);
  else drawObserve(lc, k);
  lc.restore();
  rimLight(lc, k);
  c.drawImage(layer, 0, 0);
  drawBubbleFront(c, k);
  drawSparkles(c, k);
}

// All frames of a pose as canvases (to register as textures).
export function drawRooBubbleFrames(pose: BubblePose): HTMLCanvasElement[] {
  return Array.from({ length: BUBBLE_FRAMES }, (_, k) => {
    const canvas = document.createElement('canvas');
    canvas.width = BUBBLE_SIZE;
    canvas.height = BUBBLE_SIZE;
    drawRooBubbleFrame(canvas.getContext('2d') as Ctx, k, pose);
    return canvas;
  });
}
