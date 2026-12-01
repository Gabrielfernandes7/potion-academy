// Types of stages and chapters (no data or logic).
import type { EnemyKind } from '../entities/enemies/defs';
import type { Objective } from '../objective';
import type { BlockStyle } from './blockStyles';

export type StageKind = 'lab' | 'crypt' | 'boss' | 'garden';
export type StageTheme = 'stone' | 'crypt' | 'garden' | 'observatory';
export type BossId = 'belladonna' | 'mandrake' | 'chimera' | 'lion' | 'ouroboros';

// How many enemies of a kind: `start` at the beginning; if there is `every`, one more every N broken crates, up to `max`.
export interface EnemyRule {
  kind: EnemyKind;
  start: number;
  max: number;
  every?: number;
  chase?: boolean; // the frog of this rule chases Roo when Roo is close (issue #17; stage 1 has none)
}

// The item a chest can hold, with the chance of each (the chances add up to 1).
// Regra: quanto maior a recompensa, menor a chance.
export interface ChestOdd { chance: number; prize: 'heart' | 'bomb_up' | 'fire_up' | 'speed_up' | 'time_up' }

// What goes into a stage definition (chapter and position come from the chapter, see chapters).
export interface StageSpec {
  kind: StageKind;
  name: string; // stage name in the story (O CHAMADO...)
  boss?: BossId; // the stage's boss (see game/entities/bosses/BossBase.ts)
  place: string; // place where it happens (shown on the map and on the intro card)
  story: string; // a line of story, shown on entering
  tip?: string; // tip shown on entering the stage
  fog?: { radius: number }; // fog: Roo only sees `radius` tiles around (see game/effects/Fog.ts)
  time: number; // ms
  blockChance: number;
  door: boolean; // stage with a door (the boss has no door)
  objective?: Objective; // what opens the door; without it, the 3 gems (game/objective.ts)
  enemies: EnemyRule[];
  theme: StageTheme;
  block?: BlockStyle; // the stage's destructible block (see game/stages/blockStyles.ts); without it, wood or flowerbed
  track: string; // the stage's music track (see SCENE_TRACKS in audio/tracks.ts)
  chest: ReadonlyArray<ChestOdd>; // chest item roll on this stage
}

// The stage as the game uses it: the definition plus the chapter and its position in it (filled in stages/index.ts).
export interface StageDef extends StageSpec {
  chapter?: string; // chapter the stage belongs to (A TORRE / DUELO...)
  part?: string; // position in the chapter (1/4, 2/4, 3/4, chefe)
}

// A chapter: a group of stages in order. Grouped ones appear on the valley map as a single place
// (tapping opens the chapter map); ungrouped ones appear as loose stages.
export interface ChapterSpec {
  id: string;
  name: string;
  place: string;
  grouped: boolean;
  stages: StageSpec[];
}

// The chapter on the map: its stages are first..last (stage numbers, from 1).
export interface ChapterDef { id: string; name: string; place: string; first: number; last: number }
