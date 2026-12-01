// Generates the procedural textures and opens the menu. The textures of Roo's forms (1536, four forms) do not hold up the
// opening: the menu opens right away and they are generated in chunks, one stage of one form at a time, while the player reads the
// menu. RooFormSystem ensures the form it is about to use at transformation time (`addRooFormTextures` is idempotent), so it is never missing.
import Phaser from 'phaser';
import { TEXTURES_READY } from '../game/events';
import { FORM_IDS } from '../game/forms';
import { generateTextures } from '../textures';
import { addRooFormTextures } from '../textures/rooFormTextures';

const STAGES = [1, 2, 3, 4];
const CHUNK_DELAY_MS = 60; // between one chunk and the next: lets the menu and the music breathe

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    generateTextures(this);
    this.game.events.emit(TEXTURES_READY);
    this.scene.start('Menu');
    // in the background: one form and one stage per chunk. A browser timer (not the scene's): `scene.start('Menu')` ends
    // this scene, and the texture manager belongs to the game, so it keeps working
    const jobs = FORM_IDS.flatMap(form => STAGES.map(stage => ({ form, stage })));
    let i = 0;
    const next = (): void => {
      const job = jobs[i++];
      if (!job) return;
      addRooFormTextures(this, { forms: [job.form], stages: [job.stage] });
      window.setTimeout(next, CHUNK_DELAY_MS);
    };
    window.setTimeout(next, CHUNK_DELAY_MS * 4);
  }
}
