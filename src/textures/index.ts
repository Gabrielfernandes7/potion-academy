// Generates all of the game's procedural textures (no external assets).
import Phaser from 'phaser';
import { createMaker } from './make';
import { drawTerrain } from './terrain';
import { drawGarden } from './garden';
import { drawBlocks } from './blocks';
import { drawPotions } from './potions';
import { drawRooTextures } from './roo';
import { drawEntities } from './entities';
import { drawNewEnemies } from './enemiesNew';
import { drawMaster } from './master';
import { drawHudIcons } from './hud';
import { drawMenuTextures } from './menu';
import { BOSS_DEFS, BOSS_IDS } from '../game/entities/bosses/defs';
import { drawAnselmoTextures } from './anselmo';
import { drawWeaknessBadges } from './weaknessBadge';
import { drawBraziers } from './brazier';
import { addAnselmoBless, addBossPoses, addDerivedPoses } from './poses';
import { drawTransformCircles } from './transformFx';
import { BUBBLE_POSES, drawRooBubbleFrames } from './rooBubble';
import { outlineTexture } from './outline';
import { CONFIG } from '../config';

// Baby Roo inside the bubble: frames roo_bubble_<pose>_0..15 (the GIF loop).
function addRooBubble(scene: Phaser.Scene): void {
  for (const pose of BUBBLE_POSES) drawRooBubbleFrames(pose).forEach((canvas, i) => scene.textures.addCanvas(`roo_bubble_${pose}_${i}`, canvas));
}

export interface GenerateOptions {
  /** The 16 poses of baby Roo in the bubble (only the Book of Roo and the catalog use them; they cost ~180 ms at boot on every page and the game). */
  bubble?: boolean;
}

export function generateTextures(scene: Phaser.Scene, o: GenerateOptions = {}): void {
  const { g, make } = createMaker(scene);
  drawTerrain(make);
  drawGarden(make);
  drawBlocks(make);
  drawPotions(make);
  drawRooTextures(g, CONFIG.tile);
  // outline only on the walking Roo (the menu and reading poses have their own background)
  for (let fi = 0; fi < 4; fi++) for (const dir of ['down', 'up', 'side']) outlineTexture(scene, `roo_${dir}_${fi}`);
  if (o.bubble) addRooBubble(scene);
  drawEntities(make);
  drawNewEnemies(make);
  drawMaster(make);
  drawBraziers(make);
  drawTransformCircles(make);
  // the ring that opens on each tile of an explosion (one image, instead of a vector circle per tile)
  make('fx_ring', (g, T) => { g.lineStyle(2, 0xffffff, 0.95); g.strokeCircle(T / 2, T / 2, 10.5); g.fillStyle(0xffffff, 0.18); g.fillCircle(T / 2, T / 2, 10.5); });
  drawHudIcons(g);
  drawMenuTextures(g);
  for (const id of BOSS_IDS) {
    const { prefix, draw } = BOSS_DEFS[id].sprite; // the bosses come from the registry
    draw(g, CONFIG.tile);
    // dark outline on all the boss frames (readable on any floor). `minAlpha`: the translucent shadow and
    // glow get no border. scripts/silhouettes.cjs checks the border contrast.
    for (const key of scene.textures.getTextureKeys()) if (key.startsWith(prefix + '_')) outlineTexture(scene, key, 0.5);
  }
  addBossPoses(scene, BOSS_IDS.map(id => BOSS_DEFS[id].sprite.prefix));
  drawAnselmoTextures(scene);
  drawWeaknessBadges(scene);
  addAnselmoBless(scene);
  addDerivedPoses(scene); // poses derived from the frames above (needs the outlines already done)
  g.destroy();
}
