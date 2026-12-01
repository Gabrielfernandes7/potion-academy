// Effects of being hit by an element (enemy or Roo): particles and a color of its own for each.
import Phaser from 'phaser';
import type { ElementId } from '../../config';
import { fxPool } from '../fx/particlePool';

// Effect on whoever is hit, by element: what remains after the explosion.
// fire: embers and rising smoke; water: falling splashes; earth: stone chips and dust;
// air: sparks swirling in the air.
const HIT_FX: Record<ElementId, {
  texture: string; speed: { min: number; max: number }; angle: { min: number; max: number };
  gravity: number; life: { min: number; max: number }; size: number; count: number; tint: number[]; blend: string;
}> = {
  fire: { texture: 'menu_spark', speed: { min: 40, max: 110 }, angle: { min: -120, max: -60 }, gravity: -60, life: { min: 500, max: 900 }, size: 1.8, count: 9, tint: [0xff7043, 0xffb74d, 0xffd54f], blend: 'ADD' },
  water: { texture: 'menu_bubble', speed: { min: 60, max: 140 }, angle: { min: 200, max: 340 }, gravity: 260, life: { min: 450, max: 700 }, size: 1.1, count: 10, tint: [0x4fc3f7, 0xb3e5fc, 0xffffff], blend: 'NORMAL' },
  earth: { texture: 'menu_spark', speed: { min: 30, max: 100 }, angle: { min: -170, max: -10 }, gravity: 380, life: { min: 400, max: 650 }, size: 1.8, count: 8, tint: [0x8d6e63, 0x6d4c41, 0xa1887f], blend: 'NORMAL' },
  air: { texture: 'menu_spark', speed: { min: 30, max: 90 }, angle: { min: 0, max: 360 }, gravity: -30, life: { min: 500, max: 900 }, size: 1.5, count: 12, tint: [0xffffff, 0xe0d8ff, 0xb3e5fc], blend: 'ADD' },
};

// Color that tints Roo when hit by each element.
export const HIT_TINT: Record<ElementId, number> = {
  fire: 0xff7043,
  water: 0x4fc3f7,
  earth: 0xa1887f,
  air: 0xe0d8ff,
};

// A handful of element particles: embers (fire), drops (water), pebbles (earth), sparkles (air).
export function hitFx(scene: Phaser.Scene, px: number, py: number, element: ElementId): void {
  const c = HIT_FX[element];
  fxPool(scene).burst(`hit:${element}`, c.texture, {
    speed: c.speed,
    angle: c.angle,
    gravityY: c.gravity,
    lifespan: c.life,
    scale: { start: c.size, end: 0 },
    alpha: { start: 1, end: 0 },
    tint: c.tint,
    blendMode: c.blend,
  }, px, py, c.count, 10);
}
