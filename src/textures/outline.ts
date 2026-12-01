// Dark 1 px outline around an already generated texture (readability on light floors, like the garden).
import Phaser from 'phaser';

export const OUTLINE_COLOR = '#1c1410';

// Offsets of the 8 neighbours: copying the image at these positions, painted dark, draws the outline.
export const OUTLINE_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1],
];

/**
 * `minAlpha` (0..1): only pixels with at least this opacity go into the outline. With 0 (default) any visible
 * pixel counts; use a higher value when the texture has a translucent shadow or glow that should not get a border.
 */
export function outlineTexture(scene: Phaser.Scene, key: string, minAlpha = 0): void {
  const tex = scene.textures.get(key);
  const src = tex.getSourceImage() as HTMLCanvasElement;
  if (!src || !('getContext' in src)) return;
  const w = src.width;
  const h = src.height;
  // dark layer: the silhouette painted dark
  const dark = document.createElement('canvas');
  dark.width = w;
  dark.height = h;
  const dctx = dark.getContext('2d');
  const sctx = src.getContext('2d');
  if (!dctx || !sctx) return;
  dctx.drawImage(src, 0, 0);
  if (minAlpha > 0) {
    // threshold: erases the translucent pixels of the dark layer (the shadow and the glow get no outline)
    const data = dctx.getImageData(0, 0, w, h);
    const cut = minAlpha * 255;
    for (let i = 3; i < data.data.length; i += 4) if (data.data[i] < cut) data.data[i] = 0;
    dctx.putImageData(data, 0, 0);
  }
  dctx.globalCompositeOperation = 'source-in';
  dctx.fillStyle = OUTLINE_COLOR;
  dctx.fillRect(0, 0, w, h);
  // original on top of 8 shifted dark copies
  const original = document.createElement('canvas');
  original.width = w;
  original.height = h;
  original.getContext('2d')?.drawImage(src, 0, 0);
  sctx.clearRect(0, 0, w, h);
  for (const [dx, dy] of OUTLINE_OFFSETS) sctx.drawImage(dark, dx, dy);
  sctx.drawImage(original, 0, 0);
  tex.source[0].update(); // re-uploads the changed canvas to the GPU
}
