// Broomstick Roo: a witch dog with a hat, a wand and a cloak.
//
// Poses:
// - 'awake': 4 walk frames per direction (idle uses frames 0 and 1).
// - 'sleep': 2 breathing frames with eyes closed and head drooping.
// - 'stir' : 2 side frames, arm stretched out and no wand (the wand is drawn by the menu
//            scene, which moves it over the cauldron).
// - 'maestro': the 'stir' pose in a tailcoat and Beethoven hair (used in the Music Room).
// - 'read'  : facing front (dir 'down'), reading; the viewer sees the book's cover, Roo sees the pages; 9 frames, the leaf turns from 1 to 7.
//
// The right side is the one drawn; the left version is a flipX done in MainScene.
//
// The texture has ROO_HEAD_ROOM extra px above the tile: the ears and hat go past 40 px and used to
// be clipped. The sprite uses rooOriginY() to stay aligned to the tile center.
import Phaser from 'phaser';
import { ROO_HEAD_ROOM, rooTextureHeight } from './rooGeometry';

type RooDir = 'down' | 'up' | 'side';
type RooPose = 'awake' | 'sleep' | 'stir' | 'maestro' | 'read';


type Pt = readonly [number, number];

const CAPE_BASE = 0x4a148c;
const CAPE_DARK = 0x2e0a5c;
const CAPE_LIGHT = 0x7e3fd0;
const GOLD = 0xffd54f;
const GOLD_TRIM = 0xd9a441;
const FUR = 0xff9a3a;

type Gfx = Phaser.GameObjects.Graphics;

// Lower hem of the cloak with "teeth" that alternate in height and ripple with the step.
// `center` makes the ripple grow toward the edges (symmetric cloak, from behind).
function hemPoints(xs: number[], baseY: number, flutter: number, center?: number): Pt[] {
  return xs.map((x, i) => {
    const scallop = i % 2 === 0 ? 0 : 2.2;
    const k = center === undefined ? i / (xs.length - 1) + 0.25 : 0.25 + 0.75 * Math.min(1, Math.abs(x - center) / 13);
    return [x, baseY + scallop + flutter * 0.9 * k] as const;
  });
}

function fillPoly(g: Gfx, pts: Pt[], color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillPath();
}

function strokeLine(g: Gfx, pts: Pt[], color: number, width: number, alpha = 1): void {
  g.lineStyle(width, color, alpha);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokePath();
}

// Golden buckle with a glint, where the cloak fastens.
function drawClasp(g: Gfx, x: number, y: number): void {
  g.fillStyle(GOLD_TRIM);
  g.fillCircle(x, y, 2);
  g.fillStyle(GOLD);
  g.fillCircle(x, y, 1.5);
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(x - 0.5, y - 0.6, 0.5);
}

function drawWand(g: Gfx, x0: number, y0: number, x1: number, y1: number): void {
  g.lineStyle(2.5, 0x8b6f47);
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.strokePath();
  g.fillStyle(GOLD);
  g.fillCircle(x1, y1 - 1, 2);
  g.fillStyle(0xffeb3b);
  g.fillCircle(x1, y1 - 1, 1);
}

function drawRooFrame(g: Gfx, T: number, frame: number, dir: RooDir, pose: RooPose = 'awake'): void {
  g.clear();
  const sleep = pose === 'sleep';
  const maestro = pose === 'maestro';
  const reading = pose === 'read'; // standing still, with an open book in front of the face (the frames turn the page)
  const stir = pose === 'stir' || maestro; // maestro is the "stir" pose in a tailcoat and Beethoven hair
  const still = sleep || stir || reading; // no step sway
  const f = frame % 4;
  const B = T + ROO_HEAD_ROOM; // frame base (ground)

  const walkBob = still ? 0 : [0, 1.2, 0, -1.2][f];
  const droop = sleep ? 1.5 : 0; // the head drops a little
  const breath = reading ? (frame >= 3 && frame <= 6 ? 1 : 0) : sleep ? (f % 2 === 1 ? 1.4 : 0) : stir ? (f % 2 === 1 ? 1 : 0) : ((f === 1 || f === 3) ? 1 : 0);
  const earTwitch = still ? 0 : (f === 1 ? -1.5 : (f === 3 ? 1 : 0));
  const legPhase = (f === 0 || f === 1) ? 1 : -1;
  const legL = still ? 0 : legPhase * (f % 2 === 0 ? 3.2 : 1.8);
  const legR = still ? 0 : -legPhase * (f % 2 === 0 ? 3.2 : 1.8);
  const wandWave = still ? 0 : Math.sin(f * Math.PI / 2) * 2;
  // the cloak ripples with the step; standing still, it settles
  const flutter = still ? 0 : [0, 1, 0, -1][f];
  const cx = T / 2;
  const cy = T / 2 + 1 + walkBob + droop + ROO_HEAD_ROOM;

  // sombra
  g.fillStyle(0x000000, 0.2);
  g.fillEllipse(cx, B - 2, 16, 3.5);

  // closed eye: a downward arc
  const closedEye = (ex: number, ey: number, r: number): void => {
    g.lineStyle(1.2, 0x1a1a1a);
    g.beginPath();
    g.arc(ex, ey, r, 0.2, Math.PI - 0.2, false);
    g.strokePath();
  };

  // floppy dog ear: starts at the top of the head, rises a little and falls outward and down. (They used to be two
  // tall, straight ears that read as a rabbit; Roo is a dog.) The dark tip sways with the step.
  const drawEar = (ex: number, ey: number, flip: boolean): void => {
    const s = flip ? -1 : 1;
    const sway = earTwitch * 0.35;
    g.fillStyle(0xe07820);
    g.fillEllipse(ex + s * 0.3, ey - 3.6, 4.6, 5.4); // the root, at the top of the head
    g.fillEllipse(ex + s * 2.6, ey + 1.6 + sway, 4.8, 10.4); // the body, hanging beside the face
    g.fillStyle(0xffd8a0);
    g.fillEllipse(ex + s * 2.2, ey + 1.2 + sway, 2, 6.4); // the pink inside
    g.fillStyle(0xb85a14);
    g.fillEllipse(ex + s * 2.9, ey + 6.4 + sway, 3.6, 3.4); // the tip, darker
  };

  const drawHatBrim = (x: number, y: number, w: number): void => {
    g.fillStyle(CAPE_BASE);
    g.fillEllipse(x, y, w, 3);
    g.fillStyle(GOLD);
    g.fillEllipse(x, y - 0.3, w - 0.5, 1.5);
  };

  if (dir === 'side') drawSide();
  else if (dir === 'up') drawBack();
  else drawFront();

  // side view (facing right)
  function drawSide(): void {
    // hind leg
    g.fillStyle(0xe89040);
    g.fillEllipse(cx - 3 + legL * 0.2, cy + 9, 6.5, 5.5);
    g.fillStyle(0xd07828);
    g.fillRect(cx - 4 + legL * 0.35, cy + 12, 5, 6);
    g.fillStyle(0xa85814);
    g.fillEllipse(cx - 2 + legL * 0.35, B - 3, 9, 3.5);
    g.fillStyle(0x6d3a0c);
    g.fillRect(cx - 5 + legL * 0.35, B - 3.5, 1.8, 1.8);
    g.fillRect(cx - 2.5 + legL * 0.35, B - 3, 1.8, 1.8);

    // body with pouch
    g.fillStyle(FUR);
    g.fillEllipse(cx + 1, cy + 2 + breath * 0.4, 15, 17);
    g.fillStyle(0xffe4b0);
    g.fillEllipse(cx + 4, cy + 5 + breath * 0.3, 9, 10);
    g.fillStyle(0xf5c888);
    g.fillEllipse(cx + 4, cy + 7 + breath * 0.2, 6, 5);

    // cloak: falls from the shoulders covering the back and flows behind (over the body)
    const hem = hemPoints([cx + 3, cx - 2, cx - 7, cx - 12], cy + 14, flutter);
    fillPoly(g, [
      [cx - 5, cy - 4], [cx + 3, cy - 3.5], [cx + 4.5, cy + 5], ...hem,
      [cx - 12.5 - flutter * 0.6, cy + 8], [cx - 8.5, cy + 1],
    ], CAPE_BASE);
    fillPoly(g, [[cx - 5, cy - 4], [cx + 3, cy - 3.5], [cx + 3.8, cy + 1], [cx - 7, cy + 1]], CAPE_LIGHT, 0.5);
    strokeLine(g, [[cx - 1, cy - 1.5], hem[1]], CAPE_DARK, 1, 0.7);
    strokeLine(g, [[cx - 5, cy], hem[2]], CAPE_DARK, 1, 0.7);
    strokeLine(g, [[cx + 3, cy - 3.5], [cx + 4.5, cy + 5], ...hem], GOLD_TRIM, 1.2, 0.9);

    // gola
    g.fillStyle(CAPE_BASE);
    g.fillEllipse(cx - 0.5, cy - 4, 10, 4);
    strokeLine(g, [[cx - 5, cy - 3.2], [cx + 4, cy - 2.8]], GOLD_TRIM, 0.8, 0.9);

    // tail: comes out from under the cloak
    g.fillStyle(0xd07020);
    g.fillEllipse(cx - 13, cy + 8, 11, 5);
    g.fillStyle(0xb05818);
    g.fillCircle(cx - 18, cy + 7.5, 3.2);
    g.fillStyle(0xffc070);
    g.fillCircle(cx - 16.5, cy + 6.5, 1.3);

    // front leg (over the cloak)
    g.fillStyle(0xe89040);
    g.fillEllipse(cx + 3 + legR * 0.2, cy + 10, 6, 5);
    g.fillStyle(0xd07828);
    g.fillRect(cx + 2 + legR * 0.35, cy + 13, 4.5, 5);
    g.fillStyle(0xa85814);
    g.fillEllipse(cx + 4 + legR * 0.35, B - 3, 8, 3.2);

    // head and snout
    g.fillStyle(0xffa448);
    g.fillEllipse(cx + 2, cy - 10, 12, 12);
    g.fillStyle(0xffe4b0);
    g.fillEllipse(cx + 7, cy - 8, 7, 5.5);
    g.fillStyle(0x5d3a28);
    g.fillEllipse(cx + 10, cy - 8.5, 2.6, 2);

    drawEar(cx - 1, cy - 16, false);

    if (sleep) {
      closedEye(cx + 4.5, cy - 11, 1.8);
    } else {
      g.fillStyle(0x1a1a1a);
      g.fillCircle(cx + 4.5, cy - 11, 2.1);
      g.fillStyle(0xffffff);
      g.fillCircle(cx + 5.1, cy - 11.5, 0.9);
    }
    g.fillStyle(0xc06018);
    g.fillRect(cx + 2, cy - 13.5, 5, 1.3);

    // hat
    g.fillStyle(CAPE_BASE);
    g.fillTriangle(cx + 2, cy - 22, cx - 2, cy - 12, cx + 6, cy - 12);
    drawHatBrim(cx + 2, cy - 11.5, 11);
    g.fillStyle(GOLD);
    g.fillCircle(cx + 2, cy - 21, 1.2);

    if (maestro) drawMaestroOutfit();

    if (stir) {
      // "stir" pose: no arm or wand in the sprite; the menu scene draws them in motion
    } else {
      // front arm + wand (at rest the wand hangs down)
      g.fillStyle(FUR);
      g.fillCircle(cx + 8, cy + 3, 4);
      drawWand(g, cx + 12 + wandWave, cy - 2, cx + (sleep ? 15 : 16) + wandWave, cy - (sleep ? 6 : 12));
    }

    drawClasp(g, cx + 3.5, cy - 2);
  }

  // reading book (front view)
  // Roo reads: the pages face Roo and the viewer sees the COVER (purple, with golden ornaments),
  // over the chest and below the chin. Only the edge of the pages shows above the cover. Frames 1 to 7: the right
  // hand pulls the leaf, which passes over the book from right to left. Frames 0 and 8: still.
  function drawReadingBook(): void {
    const COVER = 0x6a1b9a;
    const COVER_DARK = 0x4a148c;
    const top = cy - 3;
    const bottom = cy + 9;
    const flipping = frame > 0 && frame < 8;
    const theta = (frame / 8) * Math.PI;
    const w = flipping ? 9.5 * Math.cos(theta) : 9.5; // position of the leaf's tip relative to the spine
    const lift = flipping ? Math.sin(theta) * 5.2 : 0; // the leaf curves upward as it turns

    // edge of the pages, right above the cover
    g.fillStyle(0xfff3d6);
    g.fillRect(cx - 9.5, top - 2.2, 19, 2.4);
    g.fillStyle(0xd9c7a0);
    g.fillRect(cx - 9.5, top - 0.6, 19, 0.7);
    // leaf in flight: shows only as a light arc above the cover
    if (flipping) {
      const pts: Array<[number, number]> = [
        [cx, top + 0.5], [cx + w * 0.3, top - 2 - lift], [cx + w * 0.75, top - 1.5 - lift * 0.85],
        [cx + w, top - 0.5 - lift * 0.35], [cx + w, top + 0.5],
      ];
      fillPoly(g, pts, w >= 0 ? 0xfffaf0 : 0xeadcb8);
      strokeLine(g, pts.slice(0, 4), 0xc9b48a, 1, 1);
    }

    // back cover: two halves joined by the spine, with golden trim
    g.fillStyle(COVER_DARK);
    g.fillRoundedRect(cx - 11.5, top - 0.5, 23, bottom - top + 2, 1.8);
    g.fillStyle(COVER);
    g.fillRoundedRect(cx - 11, top, 22, bottom - top + 1, 1.5);
    g.fillStyle(0x3a0f70);
    g.fillRect(cx - 0.7, top, 1.4, bottom - top + 1); // lombada
    g.lineStyle(0.8, GOLD_TRIM, 0.95);
    g.strokeRect(cx - 10, top + 1, 9, bottom - top - 1);
    g.strokeRect(cx + 1, top + 1, 9, bottom - top - 1);
    // golden diamond on each half
    g.fillStyle(GOLD);
    for (const ox of [-5.5, 5.5]) {
      g.fillTriangle(cx + ox, cy + 0.2, cx + ox + 2.2, cy + 3, cx + ox, cy + 5.8);
      g.fillTriangle(cx + ox, cy + 0.2, cx + ox - 2.2, cy + 3, cx + ox, cy + 5.8);
    }

    // hands: the left holds the edge; the right holds the edge and, when turning, rises and follows the leaf
    g.fillStyle(FUR);
    g.fillCircle(cx - 11.5, bottom - 1.5, 2.6);
    const hx = flipping ? cx + w + (w >= 0 ? 1.4 : -1.4) : cx + 11.5;
    const hy = flipping ? top + 0.5 - lift * 0.4 : bottom - 1.5;
    g.fillCircle(hx, hy, 2.3);
  }

  // maestro outfit (on the side view)
  // Gray, unruly hair (Beethoven), a white cravat and a black tailcoat with golden buttons.
  function drawMaestroOutfit(): void {
    const COAT = 0x1d1b22;
    const HAIR = 0xd3cdc4;
    const HAIR_SHADE = 0x9c958c;
    // tailcoat: from the collar to the tails, over the cloak
    fillPoly(g, [
      [cx - 5, cy - 3], [cx + 4.5, cy - 3], [cx + 5.5, cy + 5], [cx + 1, cy + 7],
      [cx - 2, cy + 14], [cx - 10, cy + 15], [cx - 8, cy + 4],
    ], COAT);
    // peitilho branco e gravata
    fillPoly(g, [[cx + 0.5, cy - 3], [cx + 4.5, cy - 3], [cx + 3.5, cy + 4]], 0xffffff);
    g.fillStyle(0xffffff);
    g.fillEllipse(cx + 2.5, cy - 3.8, 5.5, 2.6);
    g.fillStyle(0x1a1a1a);
    g.fillCircle(cx + 2.5, cy - 3.8, 0.8);
    // golden buttons
    g.fillStyle(GOLD);
    g.fillCircle(cx + 2.5, cy + 1.5, 0.9);
    g.fillCircle(cx + 2.8, cy + 5.5, 0.9);
    // hair: a gray mass behind and above the head, not touching the eyes
    g.fillStyle(HAIR);
    g.fillEllipse(cx + 0.5, cy - 16, 15, 9);
    g.fillEllipse(cx - 4, cy - 12, 5.5, 8);
    g.fillEllipse(cx + 6, cy - 19, 7, 4);
    g.fillStyle(HAIR_SHADE);
    g.fillEllipse(cx - 1, cy - 13.5, 8, 2.5);
    g.fillEllipse(cx + 4, cy - 18.5, 6, 1.6);
    // the ear sits over the hair
    drawEar(cx - 1, cy - 16, false);
  }

  // from behind
  function drawBack(): void {
    // tail (shows below the cloak's hem)
    g.fillStyle(0xd07020);
    g.fillEllipse(cx, B - 3.5, 7, 4);

    // pernas
    g.fillStyle(0xe89040);
    g.fillEllipse(cx - 5 + legL * 0.55, cy + 10 + Math.max(0, -legL) * 0.35, 6.5, 5.5);
    g.fillEllipse(cx + 5 + legR * 0.55, cy + 10 + Math.max(0, -legR) * 0.35, 6.5, 5.5);
    g.fillStyle(0xd07828);
    g.fillRect(cx - 7 + legL * 0.55, cy + 12 + Math.max(0, -legL) * 0.35, 4, 5);
    g.fillRect(cx + 3 + legR * 0.55, cy + 12 + Math.max(0, -legR) * 0.35, 4, 5);
    g.fillStyle(0xa85814);
    g.fillEllipse(cx - 5 + legL * 0.55, B - 3 + Math.max(0, -legL) * 0.45, 9, 3.5);
    g.fillEllipse(cx + 5 + legR * 0.55, B - 3 + Math.max(0, -legR) * 0.45, 9, 3.5);

    // corpo
    g.fillStyle(FUR);
    g.fillEllipse(cx, cy + 2 + breath * 0.3, 15, 17);

    // cloak covering the whole back, shoulders and arms
    const hem = hemPoints([cx + 13, cx + 8, cx + 2.5, cx - 2.5, cx - 8, cx - 13], cy + 14, flutter, cx);
    fillPoly(g, [[cx - 8, cy - 4.5], [cx + 8, cy - 4.5], [cx + 11, cy + 3], ...hem, [cx - 11, cy + 3]], CAPE_BASE);
    fillPoly(g, [[cx - 3, cy - 4], [cx + 3, cy - 4], [cx + 4, cy + 11], [cx - 4, cy + 11]], CAPE_LIGHT, 0.3);
    strokeLine(g, [[cx - 5.5, cy - 2], [cx - 8, cy + 13]], CAPE_DARK, 1, 0.6);
    strokeLine(g, [[cx + 5.5, cy - 2], [cx + 8, cy + 13]], CAPE_DARK, 1, 0.6);
    strokeLine(g, [[cx, cy - 3], [cx, cy + 13]], CAPE_DARK, 1, 0.45);
    strokeLine(g, hem, GOLD_TRIM, 1.2, 0.9);

    // gola
    g.fillStyle(CAPE_BASE);
    g.fillEllipse(cx, cy - 4.5, 16, 4.5);
    strokeLine(g, [[cx - 7, cy - 4], [cx + 7, cy - 4]], GOLD_TRIM, 0.8, 0.9);

    // head
    g.fillStyle(0xffa448);
    g.fillEllipse(cx, cy - 10, 12, 12);
    drawEar(cx - 6.5, cy - 16, true);
    drawEar(cx + 6.5, cy - 16, false);

    // hat (from behind)
    g.fillStyle(CAPE_BASE);
    g.fillTriangle(cx, cy - 22, cx - 3, cy - 12, cx + 3, cy - 12);
    drawHatBrim(cx, cy - 11.5, 11);
    g.fillStyle(GOLD);
    g.fillCircle(cx, cy - 21, 1.2);

    // hands coming out of the cloak; wand at the side (no longer covers the head)
    g.fillStyle(FUR);
    g.fillCircle(cx - 11, cy + 6, 3);
    g.fillCircle(cx + 11, cy + 5, 3);
    drawWand(g, cx + 11.5 + wandWave * 0.5, cy + 3, cx + (sleep ? 13.5 : 14) + wandWave * 0.5, cy - (sleep ? 3 : 11));
  }

  // front view
  function drawFront(): void {
    // big dog feet
    g.fillStyle(0xe89040);
    g.fillEllipse(cx - 5.5 + legL * 0.22, cy + 10, 6.5, 5.5);
    g.fillEllipse(cx + 5.5 + legR * 0.22, cy + 10, 6.5, 5.5);
    g.fillStyle(0xd07828);
    g.fillRect(cx - 6.5 + legL * 0.22, cy + 13, 5, 5);
    g.fillRect(cx + 1.5 + legR * 0.22, cy + 13, 5, 5);
    g.fillStyle(0xa85814);
    g.fillEllipse(cx - 5.5 + legL * 0.22, B - 3, 10, 3.5);
    g.fillEllipse(cx + 5.5 + legR * 0.22, B - 3, 10, 3.5);
    g.fillStyle(0x6d3a0c);
    g.fillRect(cx - 9 + legL * 0.22, B - 3.5, 1.8, 1.8);
    g.fillRect(cx - 6.5 + legL * 0.22, B - 3, 1.8, 1.8);
    g.fillRect(cx + 5 + legR * 0.22, B - 3.5, 1.8, 1.8);
    g.fillRect(cx + 7.5 + legR * 0.22, B - 3, 1.8, 1.8);

    // body with pouch
    g.fillStyle(FUR);
    g.fillEllipse(cx, cy + 2 + breath * 0.5, 15, 17);
    g.fillStyle(0xffe4b0);
    g.fillEllipse(cx, cy + 5 + breath * 0.4, 11, 11);
    g.fillStyle(0xf5c888);
    g.fillEllipse(cx, cy + 7 + breath * 0.3, 7, 6);

    // cloak: two flaps covering shoulders, arms and sides; an opening in front shows the pouch
    const leftHem = hemPoints([cx - 4.5, cx - 8.5, cx - 13], cy + 14, flutter * 1.2);
    const rightHem = hemPoints([cx + 4.5, cx + 8.5, cx + 13], cy + 14, -flutter * 1.2);
    fillPoly(g, [[cx - 8, cy - 4], [cx - 3.5, cy - 3.5], [cx - 4.5, cy + 6], ...leftHem, [cx - 12.5, cy + 3]], CAPE_BASE);
    fillPoly(g, [[cx + 8, cy - 4], [cx + 3.5, cy - 3.5], [cx + 4.5, cy + 6], ...rightHem, [cx + 12.5, cy + 3]], CAPE_BASE);
    fillPoly(g, [[cx - 8, cy - 4], [cx - 3.5, cy - 3.5], [cx - 4, cy + 1], [cx - 10.5, cy + 1]], CAPE_LIGHT, 0.45);
    fillPoly(g, [[cx + 8, cy - 4], [cx + 3.5, cy - 3.5], [cx + 4, cy + 1], [cx + 10.5, cy + 1]], CAPE_LIGHT, 0.45);
    strokeLine(g, [[cx - 8, cy - 1.5], leftHem[1]], CAPE_DARK, 1, 0.6);
    strokeLine(g, [[cx + 8, cy - 1.5], rightHem[1]], CAPE_DARK, 1, 0.6);
    strokeLine(g, [[cx - 3.5, cy - 3.5], [cx - 4.5, cy + 6], ...leftHem], GOLD_TRIM, 1.2, 0.9);
    strokeLine(g, [[cx + 3.5, cy - 3.5], [cx + 4.5, cy + 6], ...rightHem], GOLD_TRIM, 1.2, 0.9);

    // gola alta
    g.fillStyle(CAPE_BASE);
    g.fillEllipse(cx, cy - 4, 17, 5);
    strokeLine(g, [[cx - 7.5, cy - 4.5], [cx + 7.5, cy - 4.5]], GOLD_TRIM, 0.8, 0.9);

    // head
    g.fillStyle(0xffa448);
    g.fillEllipse(cx, cy - 10, 12, 12);
    g.fillStyle(0xffe4b0);
    g.fillEllipse(cx, cy - 6, 8, 6);
    g.fillStyle(0x5d3a28);
    g.fillEllipse(cx, cy - 6.5, 3, 2.2);

    // boca: sorriso acordada, pequeno "o" dormindo
    if (sleep) {
      g.fillStyle(0x5d3a28);
      g.fillEllipse(cx + 1, cy - 4, 1.8, 1.2);
    } else {
      g.lineStyle(1.3, 0x5d4037);
      g.beginPath();
      g.arc(cx, cy - 4.2, 2.5, 0.15, Math.PI - 0.15, false);
      g.strokePath();
    }

    drawEar(cx - 6.5, cy - 16, true);
    drawEar(cx + 6.5, cy - 16, false);

    if (sleep) {
      closedEye(cx - 3.5, cy - 11, 1.8);
      closedEye(cx + 3.5, cy - 11, 1.8);
    } else if (reading) {
      // looking down at the book: lowered pupils, drooping eyelid and a gaze that follows the leaf
      const gaze = frame > 0 && frame < 8 ? (Math.cos((frame / 8) * Math.PI) >= 0 ? 0.6 : -0.6) : 0;
      g.fillStyle(0x1a1a1a);
      g.fillCircle(cx - 3.5 + gaze, cy - 10.4, 2.2);
      g.fillCircle(cx + 3.5 + gaze, cy - 10.4, 2.2);
      g.fillStyle(0xffffff);
      g.fillCircle(cx - 2.9 + gaze, cy - 10.9, 0.8);
      g.fillCircle(cx + 4.1 + gaze, cy - 10.9, 0.8);
      g.fillStyle(0xffa448);
      g.fillRect(cx - 6, cy - 13.6, 5, 1.2);
      g.fillRect(cx + 1, cy - 13.6, 5, 1.2);
    } else {
      g.fillStyle(0x1a1a1a);
      g.fillCircle(cx - 3.5, cy - 11, 2.2);
      g.fillCircle(cx + 3.5, cy - 11, 2.2);
      g.fillStyle(0xffffff);
      g.fillCircle(cx - 2.9, cy - 11.6, 1);
      g.fillCircle(cx + 4.1, cy - 11.6, 1);
    }

    // hat (front view)
    g.fillStyle(CAPE_BASE);
    g.fillTriangle(cx, cy - 23, cx - 4, cy - 12, cx + 4, cy - 12);
    drawHatBrim(cx, cy - 11.5, 11);
    g.fillStyle(GOLD);
    g.fillCircle(cx, cy - 22, 1.3);

    // blush
    g.fillStyle(0xffab91, 0.4);
    g.fillCircle(cx - 6.5, cy - 7.5, 2);
    g.fillCircle(cx + 6.5, cy - 7.5, 2);

    if (reading) {
      drawReadingBook(); // the hands stay on the book
      return;
    }

    // hands coming out of the cloak; wand at the side (no longer covers the face)
    g.fillStyle(FUR);
    g.fillCircle(cx - 10.5, cy + 7.5, 3);
    g.fillCircle(cx + 11, cy + 6.5, 3);
    drawWand(g, cx + 11.5 + wandWave * 0.5, cy + 4.5, cx + (sleep ? 14 : 14.5) + wandWave * 0.5, cy - (sleep ? 3 : 11));
    if (!sleep) {
      // little magic stars (awake only)
      g.fillStyle(GOLD);
      g.fillCircle(cx + 17, cy - 8, 0.8);
      g.fillCircle(cx + 12, cy - 15, 0.8);
    }

    drawClasp(g, cx, cy - 2.4);
  }
}

// Generates the textures: 12 walk (4 frames x 3 directions), 6 sleep (2 x 3), 2 "stir the potion", 2 maestro and 9 reading.
export function drawRooTextures(g: Gfx, T: number): void {
  const H = rooTextureHeight(T);
  const dirs: RooDir[] = ['down', 'up', 'side'];
  for (let fi = 0; fi < 4; fi++) {
    for (const dir of dirs) {
      drawRooFrame(g, T, fi, dir, 'awake');
      g.generateTexture(`roo_${dir}_${fi}`, T, H);
    }
  }
  // reading: 9 frames (0 and 8 are still pages; 1 to 7, the page turning)
  for (let fi = 0; fi < 9; fi++) {
    drawRooFrame(g, T, fi, 'down', 'read');
    g.generateTexture(`roo_read_${fi}`, T, H);
  }
  for (let fi = 0; fi < 2; fi++) {
    for (const dir of dirs) {
      drawRooFrame(g, T, fi, dir, 'sleep');
      g.generateTexture(`roo_sleep_${dir}_${fi}`, T, H);
    }
    drawRooFrame(g, T, fi, 'side', 'maestro');
    g.generateTexture(`roo_maestro_${fi}`, T, H);
  }
}
