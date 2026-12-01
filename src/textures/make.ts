import Phaser from 'phaser';
import { CONFIG } from '../config';

export type DrawFn = (g: Phaser.GameObjects.Graphics, T: number) => void;
export type MakeFn = (key: string, draw: DrawFn) => void;

// Helper that generates a CONFIG.tile square texture from a drawing function.
export function createMaker(scene: Phaser.Scene): { g: Phaser.GameObjects.Graphics; make: MakeFn } {
  // false = does not add to the scene (it is only a temporary drawing canvas)
  const g = scene.make.graphics({}, false);
  const make: MakeFn = (key, draw) => {
    g.clear();
    draw(g, CONFIG.tile);
    g.generateTexture(key, CONFIG.tile, CONFIG.tile);
  };
  return { g, make };
}
