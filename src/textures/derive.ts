// Derived frames (squash and stretch in whole pixels): instead of redrawing a body for each pose, start from an
// existing frame and compress, stretch, shift or flash it white. No smoothing, no rotation, only whole rows of
// pixels, as the style requires (pixel art at integer scale). Used for anticipation and impact poses (crouch, jump, shrink).
import type Phaser from 'phaser';

export interface DeriveOp {
  /** Row where the body "bends": above it is the part that moves; below, the feet. Default: 55% of the height. */
  split?: number;
  /** Compress: the upper part moves down n rows (crouch, shrink). */
  squash?: number;
  /** Stretch: the upper part moves up n rows and the middle rows repeat (jump, stretch). */
  stretch?: number;
  /** Shifts the whole body n pixels sideways. */
  dx?: number;
  /** Paints the body white (flash); only where there are pixels. */
  flash?: boolean;
}

type Img = CanvasImageSource & { width: number; height: number };

/** Creates `dstKey` from `srcKey` with the requested operation. Returns false if the source frame does not exist. */
export function deriveTexture(scene: Phaser.Scene, srcKey: string, dstKey: string, op: DeriveOp): boolean {
  if (!scene.textures.exists(srcKey)) return false;
  const src = scene.textures.get(srcKey).getSourceImage() as Img;
  const w = src.width;
  const h = src.height;
  const split = op.split ?? Math.floor(h * 0.55);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return false;
  ctx.imageSmoothingEnabled = false;
  const dx = op.dx ?? 0;
  const squash = op.squash ?? 0;
  const stretch = op.stretch ?? 0;
  // feet: the lower half, always where it was
  ctx.drawImage(src, 0, split, w, h - split, dx, split, w, h - split);
  if (stretch > 0) {
    // the rows right above the feet repeat to fill the gap the body left when rising
    for (let i = 0; i < stretch; i++) ctx.drawImage(src, 0, split - 1, w, 1, dx, split - stretch + i, w, 1);
    ctx.drawImage(src, 0, 0, w, split - 1, dx, -stretch, w, split - 1);
  } else {
    ctx.drawImage(src, 0, 0, w, split, dx, squash, w, split);
  }
  if (op.flash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  if (scene.textures.exists(dstKey)) scene.textures.remove(dstKey);
  scene.textures.addCanvas(dstKey, cv);
  return true;
}
