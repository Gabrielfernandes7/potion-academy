// The master, in shadow (drawn by code, 40 px): the alchemist born into the story before the game, whom the game
// only shows as a silhouette and a voice. Tall hat with a folded tip, a hood hiding the face (only two points of candlelight),
// a cape with a torn hem and runes, a book at the belt, a staff with a pulsing crystal and a lantern hanging from a chain.
// Present in his pages, never in the flesh. Pixel art in 1 px rectangles. No cross (content rule).
import type Phaser from 'phaser';
import type { MakeFn } from './make';

const OUT = 0x120c18;
const ROBE = 0x2c2140;
const ROBE_LIGHT = 0x3d2f58;
const ROBE_DARK = 0x1d1530;
const HAT = 0x1f1630;
const HAT_LIGHT = 0x2e2246;
const GOLD = 0xb58a2f;
const GOLD_LIGHT = 0xe0b955;
const WOOD = 0x6b4a30;
const CRYSTAL = 0x9a7cf0;
const FLAME = 0xffd27a;

export function drawMaster(make: MakeFn): void {
  // 4 frames: the lantern swings on the chain (sw), the crystal pulses (pulse) and, in the third, the eyes of light blink.
  const frame = (v: 0 | 1 | 2 | 3) => (g: Phaser.GameObjects.Graphics, T: number): void => {
    const c = T / 2;
    const b = (v % 2) as 0 | 1; // the sway of the hem and the flame keeps alternating as before
    const sw = [0, 1, 0, -1][v];
    const pulse = [0, 1, 2, 1][v];
    const blink = v === 2;
    const px = (x: number, y: number, w: number, h: number, color: number, a = 1): void => {
      g.fillStyle(color, a); g.fillRect(Math.round(x), Math.round(y), w, h);
    };

    // ground: shadow
    g.fillStyle(0x000000, 0.28); g.fillEllipse(c, T - 3, 28, 5);

    // long cape: 1 px steps, wider at the bottom; outline, fabric, light on the left, folds
    for (let y = 17; y <= 35; y++) {
      const half = 6 + Math.floor((y - 17) * 0.62);
      px(c - half - 1, y, half * 2 + 2, 1, OUT);
      px(c - half, y, half * 2, 1, ROBE);
      px(c - half, y, Math.max(2, Math.floor(half / 2.4)), 1, ROBE_LIGHT);
      px(c + half - 2, y, 2, 1, ROBE_DARK);
    }
    for (const dx of [-5, 1, 6]) px(c + dx, 27, 1, 8, ROBE_DARK); // cloth folds
    // torn hem: teeth that sway between the two frames
    for (let i = -8; i <= 8; i += 3) {
      const down = (i + 8) % 6 === 0 ? 1 + b : 0;
      px(c + i - 1, 35, 3, 1 + down, OUT);
      px(c + i, 35, 1, down, ROBE_DARK);
    }
    // runes along the hem: little gold dots (no cross)
    for (let i = -8; i <= 8; i += 4) px(c + i, 33, 1, 1, GOLD, 0.8);
    px(c - 6, 31, 1, 1, GOLD, 0.6); px(c + 5, 31, 1, 1, GOLD, 0.6);

    // cord belt and the book tied to it
    px(c - 8, 24, 16, 2, OUT);
    px(c - 7, 24, 14, 1, GOLD);
    px(c - 7, 25, 14, 1, 0x7d5c1c);
    px(c + 4, 25, 5, 7, OUT);
    px(c + 5, 26, 3, 5, WOOD);
    px(c + 5, 26, 3, 1, 0x8c6240);
    px(c + 6, 28, 1, 1, GOLD_LIGHT); // book clasp

    // ombros
    px(c - 9, 17, 18, 3, OUT);
    px(c - 8, 17, 16, 3, ROBE);
    px(c - 8, 17, 4, 1, ROBE_LIGHT);

    // right arm: sleeve to the staff; a shadow hand
    px(c + 8, 18, 5, 8, OUT); px(c + 9, 18, 3, 7, ROBE);
    px(c + 9, 18, 1, 7, ROBE_LIGHT);
    px(c + 11, 24, 4, 3, OUT); px(c + 12, 25, 2, 1, 0x4a3a66);

    // hood: outline, cloth, the dark hole of the face and the two points of light
    g.fillStyle(OUT); g.fillEllipse(c, 16, 17, 13);
    g.fillStyle(ROBE); g.fillEllipse(c, 16, 15, 11);
    px(c - 6, 13, 3, 1, ROBE_LIGHT);
    g.fillStyle(0x0b0710); g.fillEllipse(c, 17, 9, 8);
    if (blink) { px(c - 3, 17, 2, 1, FLAME); px(c + 2, 17, 2, 1, FLAME); } // the third frame blinks both eyes
    else {
      px(c - 3, 16, 2, 2, FLAME);
      if (b === 0) px(c + 2, 16, 2, 2, FLAME); else px(c + 2, 17, 2, 1, FLAME); // and the second blinks just one
      px(c - 3, 16, 1, 1, 0xfff3c4);
    }

    // hat: wide brim, tall cone with a folded tip, a gold band with a moon and little stars
    g.fillStyle(OUT); g.fillEllipse(c, 11, 28, 6);
    g.fillStyle(HAT); g.fillEllipse(c, 11, 26, 4.4);
    px(c - 11, 11, 5, 1, HAT_LIGHT);
    for (let y = 2; y <= 10; y++) { // cone
      const half = 3 + Math.floor((y - 2) * 0.55);
      px(c - half - 1 - 1, y, half * 2 + 4, 1, OUT);
      px(c - half - 1, y, half * 2 + 2, 1, HAT);
      px(c - half - 1, y, 2, 1, HAT_LIGHT);
    }
    px(c + 1, 0, 4, 3, OUT); px(c + 2, 1, 3, 1, HAT); // tip folded to the right
    px(c + 5, 1, 2, 3, OUT); px(c + 5, 2, 1, 1, HAT);
    px(c - 7, 8, 14, 2, OUT); px(c - 6, 8, 12, 1, GOLD); px(c - 6, 9, 12, 1, 0x7d5c1c);
    px(c - 1, 8, 3, 2, GOLD_LIGHT); px(c + 1, 8, 1, 1, HAT); // waning moon on the band
    px(c - 3, 5, 1, 1, GOLD_LIGHT, 0.9); px(c + 2, 4, 1, 1, GOLD_LIGHT, 0.7); px(c - 1, 6, 1, 1, GOLD_LIGHT, 0.6);

    // staff on the right: shaft, golden knot and a pulsing crystal
    px(c + 13, 9, 3, 28, OUT);
    px(c + 14, 9, 1, 28, WOOD);
    px(c + 13, 20, 3, 2, GOLD);
    g.fillStyle(CRYSTAL, 0.16 + 0.07 * pulse); g.fillCircle(c + 14.5, 5, 4.5 + pulse * 0.4);
    g.fillStyle(OUT); g.fillTriangle(c + 14.5, -1, c + 11, 5, c + 18, 5); g.fillTriangle(c + 14.5, 11, c + 11, 5, c + 18, 5);
    g.fillStyle(CRYSTAL); g.fillTriangle(c + 14.5, 0, c + 12, 5, c + 17, 5); g.fillTriangle(c + 14.5, 10, c + 12, 5, c + 17, 5);
    px(c + 13, 4, 1, 2, 0xe3d6ff);

    // left arm and the lantern on the chain
    px(c - 14, 19, 6, 6, OUT); px(c - 13, 19, 4, 5, ROBE);
    px(c - 13, 19, 1, 5, ROBE_LIGHT);
    px(c - 15, 24, 4, 3, OUT); px(c - 14, 25, 2, 1, 0x4a3a66);
    px(c - 14, 27, 1, 3, GOLD); // chain (held by the hand; only the lantern swings)
    g.fillStyle(0xffa94d, 0.2 + 0.1 * b); g.fillCircle(c - 11 + sw, 32, 5);
    px(c - 17 + sw, 29, 7, 1, GOLD); // topo
    px(c - 17 + sw, 30, 7, 7, OUT);
    px(c - 16 + sw, 30, 5, 6, 0x6b4a30);
    px(c - 15 + sw, 31, 3, 4 + b, FLAME);
    px(c - 14 + sw, 32, 1, 2, 0xfff3c4);
    px(c - 17 + sw, 36, 7, 1, GOLD);
  };
  make('mestre_sombra_0', frame(0));
  make('mestre_sombra_1', frame(1));
  make('mestre_sombra_2', frame(2));
  make('mestre_sombra_3', frame(3));
}
