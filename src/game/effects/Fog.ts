// Fog: a dark layer over the stage with a clear circle around Roo. It is a screen
// effect, with no game rule (enemies stay where they are, they just cannot be seen). The pure rules
// live in fogRules.ts. Used by stages with `fog` (stages/types.ts).
import Phaser from 'phaser';
import { FOG_DARKNESS, clampFogRadius, fogRadiusPx } from './fogRules';

const BRUSH_KEY = 'fog_brush';
const BRUSH_R = 128; // radius of the brush texture (it is scaled up or down to the fog radius)
const RINGS = 5;     // outline steps: pixel art, no smooth gradient

// Stepped round brush: the center erases the fog completely and the edge, a little.
function ensureBrush(scene: Phaser.Scene): void {
  if (scene.textures.exists(BRUSH_KEY)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  for (let i = 0; i < RINGS; i++) {
    g.fillStyle(0xffffff, i === RINGS - 1 ? 1 : 0.26);
    g.fillCircle(BRUSH_R, BRUSH_R, BRUSH_R * (1 - i / RINGS));
  }
  g.generateTexture(BRUSH_KEY, BRUSH_R * 2, BRUSH_R * 2);
  g.destroy();
}

export class Fog {
  private readonly rt: Phaser.GameObjects.RenderTexture;
  private readonly brush: Phaser.GameObjects.Image;
  private radiusTiles: number;
  private darkness: number;
  private breathe = true;
  private lastX = NaN;
  private lastY = NaN;
  private lastR = NaN;
  private lastDark = NaN;

  constructor(
    private readonly scene: Phaser.Scene,
    width: number,
    height: number,
    radiusTiles: number,
    private readonly tile: number,
    depth = 16,
    color = 0x0b1220,
  ) {
    ensureBrush(scene);
    this.radiusTiles = clampFogRadius(radiusTiles);
    this.darkness = FOG_DARKNESS;
    this.color = color;
    this.rt = scene.add.renderTexture(0, 0, width, height).setOrigin(0, 0).setDepth(depth);
    this.brush = scene.make.image({ key: BRUSH_KEY, add: false }).setOrigin(0.5);
  }

  private readonly color: number;

  setRadius(radiusTiles: number): void { this.radiusTiles = clampFogRadius(radiusTiles); }
  setDarkness(d: number): void { this.darkness = Math.min(1, Math.max(0, d)); }
  setBreathing(on: boolean): void { this.breathe = on; }

  // Redraws the fog with the clear circle at (x, y), in world pixels.
  update(x: number, y: number): void {
    const r = fogRadiusPx(this.radiusTiles, this.tile, this.scene.time.now, this.breathe);
    // the fog is a texture the size of the whole game: redoing it every frame is heavy on phones. It is only redone when the position
    // or the radius (in 2 px steps, which nobody notices) changed.
    const rq = Math.round(r / 2) * 2;
    const xq = Math.round(x);
    const yq = Math.round(y);
    if (xq === this.lastX && yq === this.lastY && rq === this.lastR && this.darkness === this.lastDark) return;
    this.lastX = xq; this.lastY = yq; this.lastR = rq; this.lastDark = this.darkness;
    this.rt.clear();
    this.rt.fill(this.color, this.darkness);
    this.brush.setPosition(x, y).setScale(r / BRUSH_R);
    this.rt.erase(this.brush);
  }

  destroy(): void {
    this.brush.destroy();
    this.rt.destroy();
  }
}
