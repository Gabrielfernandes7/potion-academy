// The intro card of each stage, in DOM: an animated engraving from the Book of Roo (the same art as the book, see
// game/stageArt.ts), the place, the name, the story line and the tip. It stays on screen until the player starts (button, ENTER
// or a tap), and the stage waits for it (MainScene.introOpen). The characters in the engravings are the game's own
// textures, copied to plain canvases once (Phaser has already generated them).
import type Phaser from 'phaser';
import { stagePlate } from '../game/stageArt';
import { H, W, type Sprites } from '../pages/bookDraw';
import { SCENE_SPRITES } from '../pages/bookScenes';
import { PLATES, PLATE_SPRITES } from '../pages/plates';
import { byId, setShown } from './dom';

export interface StageIntro {
  textures: Phaser.Textures.TextureManager;
  stage: number; // 1 to 20; 0 (the Arena and the duel) uses the duel engraving
  head: string; // "O VALE · 1/4 · LABORATÓRIO DO CALDEIRÃO"
  name: string;
  story: string;
  tip?: string;
  onStart: () => void; // the player pressed COMEÇAR
}

let sprites: Sprites | null = null;
let rafId = 0;
let isOpen = false;

// Copies, once, the textures the engravings use (those that do not exist yet are left out: the engraving makes do without them).
function load(textures: Phaser.Textures.TextureManager): Sprites {
  if (sprites) return sprites;
  const out: Sprites = {};
  for (const key of [...SCENE_SPRITES, ...PLATE_SPRITES]) {
    if (!textures.exists(key) || out[key]) continue;
    const src = textures.get(key).getSourceImage() as HTMLCanvasElement;
    const copy = document.createElement('canvas');
    copy.width = src.width;
    copy.height = src.height;
    copy.getContext('2d')?.drawImage(src, 0, 0);
    out[key] = copy;
  }
  sprites = out;
  return out;
}

export function showStageIntro(o: StageIntro): void {
  const canvas = byId<HTMLCanvasElement>('intro-canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const s = load(o.textures);
  const { plate: plate, variant: variant } = stagePlate(o.stage);
  byId('intro-head').textContent = o.head;
  byId('intro-name').textContent = o.name;
  byId('intro-story').textContent = o.story;
  const tip = byId('intro-tip');
  tip.textContent = o.tip ?? '';
  tip.hidden = !o.tip;
  byId('intro-btn').onclick = o.onStart;
  isOpen = true;
  setShown('intro-overlay', true);
  byId('intro-btn').focus({ preventScroll: true });
  cancelAnimationFrame(rafId);
  if (!c) return;
  c.imageSmoothingEnabled = false;
  const t0 = performance.now();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ultimo = 0;
  const step = (agora: number): void => {
    if (!isOpen) return;
    if (agora - ultimo > 33) {
      ultimo = agora;
      PLATES[plate](c, reduced ? 4 : (performance.now() - t0) / 1000, s, variant);
    }
    if (!reduced || ultimo === 0) rafId = requestAnimationFrame(step);
  };
  rafId = requestAnimationFrame(step);
}

export function hideStageIntro(): void {
  isOpen = false;
  cancelAnimationFrame(rafId);
  setShown('intro-overlay', false);
}
