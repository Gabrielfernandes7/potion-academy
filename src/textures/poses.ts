// New Roo and enemy poses, derived from the existing frames (textures/derive.ts). Keys:
//   roo_hurt_{dir}              1 quadro: levou dano, encolhida
//   roo_cast_{dir}_0..1         2 frames: placed the potion (steps back and lets go)
//   roo_pickup_{dir}_0..1       2 frames: picked up an item (a little hop)
//   roo_win_0..2                3 frames: reached the door (jumps and celebrates)
//   roo_fall_0..2               3 quadros: game over (desaba)
//   enemy_crouch                the frog crouches before the jump
//   enemy_lantern_2             third frame of the lantern's flame
import type Phaser from 'phaser';
import { ANSELMO_COLOR } from './anselmo';
import { deriveTexture } from './derive';

const DIRS = ['down', 'up', 'side'] as const;

export function addDerivedPoses(scene: Phaser.Scene): void {
  for (const d of DIRS) {
    const base = `roo_${d}_0`;
    deriveTexture(scene, base, `roo_hurt_${d}`, { squash: 3 });
    deriveTexture(scene, base, `roo_cast_${d}_0`, { squash: 1, dx: d === 'side' ? -1 : 0 });
    deriveTexture(scene, base, `roo_cast_${d}_1`, { stretch: 1, dx: d === 'side' ? 1 : 0 });
    deriveTexture(scene, base, `roo_pickup_${d}_0`, { stretch: 2 });
    deriveTexture(scene, base, `roo_pickup_${d}_1`, { squash: 1 });
  }
  deriveTexture(scene, 'roo_down_0', 'roo_win_0', { squash: 2 });
  deriveTexture(scene, 'roo_down_0', 'roo_win_1', { stretch: 3 });
  deriveTexture(scene, 'roo_down_0', 'roo_win_2', { stretch: 1 });
  deriveTexture(scene, 'roo_down_0', 'roo_fall_0', { squash: 2 });
  deriveTexture(scene, 'roo_down_0', 'roo_fall_1', { squash: 5 });
  deriveTexture(scene, 'roo_down_0', 'roo_fall_2', { squash: 8, split: 28 });
  deriveTexture(scene, 'enemy', 'enemy_crouch', { squash: 3, split: 20 });
}

const css = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

/**
 * Friar Anselmo blesses: the right arm rises in three frames (anselmo_bless_0..2) and the hand gives off a golden glow. The
 * body is `anselmo_front_0`'s; only the arm and the light are painted on top, in pixels (a habit sleeve and a hand).
 */
export function addAnselmoBless(scene: Phaser.Scene): void {
  if (!scene.textures.exists('anselmo_front_0')) return;
  const src = scene.textures.get('anselmo_front_0').getSourceImage() as CanvasImageSource & { width: number; height: number };
  const hand: Array<[number, number]> = [[32, 25], [33, 18], [34, 11]]; // where the hand is in each frame
  hand.forEach(([hx, hy], i) => {
    const cv = document.createElement('canvas');
    cv.width = src.width;
    cv.height = src.height;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
    const px = (x: number, y: number, w: number, h: number, color: string, a = 1): void => {
      ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); ctx.globalAlpha = 1;
    };
    // the sleeve rises from the shoulder (28, 23) to the hand, in 1 px steps: first the outline, then the cloth
    const n = Math.max(Math.abs(hx - 28), 23 - hy);
    for (const pass of ['out', 'cloth'] as const) {
      for (let k = 0; k <= n; k++) {
        const x = 28 + ((hx - 28) * k) / n;
        const y = 23 + ((hy - 23) * k) / n;
        if (pass === 'out') px(x - 2, y - 1, 5, 4, css(ANSELMO_COLOR.contorno));
        else px(x - 1, y, 3, 2, css(ANSELMO_COLOR.habito));
      }
    }
    px(hx - 2, hy - 3, 4, 4, css(ANSELMO_COLOR.contorno)); // the hand
    px(hx - 1, hy - 2, 2, 2, css(ANSELMO_COLOR.pele));
    // the glow grows with the arm
    // the glow grows with the arm: a diamond of 1 px steps (no square), with a lighter core
    const glow = (r: number, color: string, a: number): void => {
      for (let dy = -r; dy <= r; dy++) { const w = r - Math.abs(dy); px(hx - 1 - w, hy - 2 + dy, 2 * w + 2, 1, color, a); }
    };
    if (i > 0) { glow(2 + 2 * i, css(0xffe9a8), 0.2); glow(1 + i, css(ANSELMO_COLOR.brilho), 0.45); }
    if (scene.textures.exists(`anselmo_bless_${i}`)) scene.textures.remove(`anselmo_bless_${i}`);
    scene.textures.addCanvas(`anselmo_bless_${i}`, cv);
  });
}

/**
 * Poses derived from the bosses (`prefix` = belladonna: witch, etc.): strike wind-up (`_windup_0..1`: crouches and gathers),
 * breath after it (`_recover`), the fall in two frames (`_fall_0..1`) and two more breathing frames (`_idle_2..3`),
 * which take the cycle from 2 to 4 frames. They start from the `idle` frames, already outlined.
 */
export function addBossPoses(scene: Phaser.Scene, prefixes: string[]): void {
  for (const p of prefixes) {
    const idle0 = `${p}_idle_0`;
    deriveTexture(scene, idle0, `${p}_windup_0`, { squash: 2 });
    deriveTexture(scene, idle0, `${p}_windup_1`, { squash: 4 });
    deriveTexture(scene, idle0, `${p}_recover`, { stretch: 1 });
    deriveTexture(scene, idle0, `${p}_fall_0`, { squash: 3 });
    deriveTexture(scene, idle0, `${p}_fall_1`, { squash: 6 });
    // the Mandrake already has six breathing frames; the others get two
    if (!scene.textures.exists(`${p}_idle_2`)) {
      deriveTexture(scene, idle0, `${p}_idle_2`, { stretch: 1 });
      deriveTexture(scene, `${p}_idle_1`, `${p}_idle_3`, { squash: 1 });
    }
  }
}
