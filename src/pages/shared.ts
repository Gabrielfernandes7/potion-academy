// What the support pages (sprite catalog, manuscript, sprite ideas, story book) used to repeat:
// booting a hidden Phaser just to generate the game textures and read them as images.
//   bootPage(Scene)      : creates the hidden Phaser.Game (CANVAS 1x1, pixel art, no audio) with the page's scene.
//   prepareTextures(this): generates the game textures and, if asked, those of Roo's forms and the icons' ink filter.
// A new page: an .html at the root, a .ts here, a line in vite.config.ts (see docs/16-guia-de-extensao.md).
import Phaser from 'phaser';
import { generateTextures } from '../textures';
import { addRooFormTextures, type FormTextureOptions } from '../textures/rooFormTextures';
import { ROUGH_FILTER } from '../ui/elementIcons';

export interface PrepareOptions {
  forms?: FormTextureOptions; // also generates the textures of Roo's forms (only the requested ones)
  roughFilter?: boolean; // puts the SVG icons' ink filter (#rough) into the document
  bubble?: boolean; // generates the poses of baby Roo in the bubble (the Book of Roo and the sprite catalog)
}

export function prepareTextures(scene: Phaser.Scene, o: PrepareOptions = {}): void {
  generateTextures(scene, { bubble: o.bubble });
  if (o.forms) addRooFormTextures(scene, o.forms);
  if (o.roughFilter && !document.getElementById('rough')) document.body.insertAdjacentHTML('afterbegin', ROUGH_FILTER);
}

export function bootPage(scene: Phaser.Types.Scenes.SceneType, parent = 'stage'): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.CANVAS, width: 1, height: 1, parent, pixelArt: true, audio: { noAudio: true }, scene: [scene],
  });
}

/** Only the textures the character pages show: the peak of each form, facing front, first frame. */
export const FORM_PREVIEW: FormTextureOptions = { stages: [4], dirs: ['down'], frames: [0] };
