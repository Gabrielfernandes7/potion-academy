// Canvas pixel reads blocked: some browsers (Safari with tracking and fingerprinting
// protection, Lockdown Mode, privacy extensions) make `getImageData` throw "InvalidStateError:
// The object is in an invalid state." Without this, Phaser itself crashes on load (it tests pixel reads when
// imported) and NOTHING appears on screen.
//
// This module must be the FIRST import of every page (before anything that imports Phaser).
// If the read fails, it returns a marked empty image, and `putImageData` ignores marked images: the canvas
// keeps what was already drawn on it. The cost is only visual (no recoloring of Roo's forms and no outline
// on the bosses), but the game opens and the characters appear.

const blank = new WeakSet<ImageData>();
let blocked = false;

/** True if the browser refused to read pixels from a canvas (effects that depend on it stay off). */
export function canvasReadBlocked(): boolean {
  return blocked;
}

if (typeof CanvasRenderingContext2D !== 'undefined') {
  const proto = CanvasRenderingContext2D.prototype;
  const originalGet = proto.getImageData;
  const originalPut = proto.putImageData;

  proto.getImageData = function (this: CanvasRenderingContext2D, ...args: Parameters<typeof originalGet>): ImageData {
    try {
      return originalGet.apply(this, args);
    } catch (error) {
      if (!blocked) console.warn('[canvasGuard] O navegador bloqueou a leitura de pixels do canvas; seguindo sem recoloração e contornos.', error);
      blocked = true;
      const [, , sw, sh] = args;
      const img = new ImageData(Math.max(1, Math.abs(Math.round(sw))), Math.max(1, Math.abs(Math.round(sh))));
      blank.add(img);
      return img;
    }
  };

  proto.putImageData = function (this: CanvasRenderingContext2D, imageData: ImageData, ...rest: unknown[]): void {
    if (blank.has(imageData)) return; // does not erase what is already drawn with an empty image
    (originalPut as (...a: unknown[]) => void).apply(this, [imageData, ...rest]);
  } as typeof originalPut;
}
