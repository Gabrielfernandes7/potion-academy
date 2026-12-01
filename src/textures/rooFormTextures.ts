// Roo transformation textures for the game: one set per form (fire, water, earth, air), stage (1 to 4), direction,
// body frame (0 to 3) and flicker phase (0 to 7), generated from Roo's normal frames (after the
// outline). Key: `roo_<form>_<stage>_<direction>_<frame>_<flicker>`. Stage 0 is normal Roo, with no texture here.
// The stage logic lives in game/forms/. For a new form, add the generator to FORM_PAINTERS.
import Phaser from 'phaser';
import type { FormId } from '../game/forms/types';
import { makeFireRoo, type FireDir } from './rooFire';
import { makeWaterRoo } from './rooWater';
import { makeEarthRoo } from './rooEarth';
import { makeAirRoo } from './rooAir';

export const FORM_DIRS: readonly FireDir[] = ['down', 'up', 'side'];
export const FORM_TREMOR_STEPS = 8; // flicker phases
export const FORM_TREMOR_MS = 90; // tempo entre fases

type Src = CanvasImageSource & { width: number; height: number };
interface Paint { dir: FireDir; frame: number; tick: number; stage: number }

// How to paint each form over the normal Roo.
const FORM_PAINTERS: Record<FormId, (src: Src, p: Paint) => HTMLCanvasElement> = {
  fire: (src, p) => makeFireRoo(src, { ...p, intensity: 'high' }),
  water: (src, p) => makeWaterRoo(src, p),
  earth: (src, p) => makeEarthRoo(src, p),
  air: (src, p) => makeAirRoo(src, p),
};

export function formTextureKey(form: FormId, stage: number, dir: string, frame: number | string, tremor: number): string {
  return `roo_${form}_${stage}_${dir}_${frame}_${tremor}`;
}

export interface FormTextureOptions { forms?: FormId[]; stages?: number[]; dirs?: FireDir[]; frames?: number[] }

/** Generates the form textures: by default all of them (4 forms x 4 stages x 3 directions x 4 frames x 8 phases). */
export function addRooFormTextures(scene: Phaser.Scene, o: FormTextureOptions = {}): void {
  const forms = o.forms ?? (Object.keys(FORM_PAINTERS) as FormId[]);
  const stages = o.stages ?? [1, 2, 3, 4];
  const dirs = o.dirs ?? FORM_DIRS;
  const frames = o.frames ?? [0, 1, 2, 3];
  for (const form of forms) {
    for (const stage of stages) {
      for (const dir of dirs) {
        for (const fr of frames) {
          const src = scene.textures.get(`roo_${dir}_${fr}`).getSourceImage() as HTMLCanvasElement;
          for (let t = 0; t < FORM_TREMOR_STEPS; t++) {
            const key = formTextureKey(form, stage, dir, fr, t);
            if (scene.textures.exists(key)) continue;
            scene.textures.addCanvas(key, FORM_PAINTERS[form](src, { dir, frame: fr, tick: t, stage }));
          }
        }
      }
    }
  }
}
