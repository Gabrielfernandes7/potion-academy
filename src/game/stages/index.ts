// The game's stages and chapters. The chapter order in CHAPTER_LIST defines the stage numbering
// (1, 2, 3...) and, for grouped chapters, the `first..last` range used by the map.
// For a new chapter: create chapters/<name>.ts and add it to CHAPTER_LIST.
import { VALLEY } from './chapters/valley';
import { RETURN_CHAPTER } from './chapters/return';
import { OBSERVATORY } from './chapters/observatory';
import { LIBRARY } from './chapters/library';
import { TOWER } from './chapters/tower';
import type { ChapterDef, ChapterSpec, StageDef } from './types';

export type { ChapterDef, ChapterSpec, StageDef, StageKind, StageTheme, StageSpec, BossId, ChestOdd, EnemyRule } from './types';

export const CHAPTER_LIST: readonly ChapterSpec[] = [VALLEY, TOWER, LIBRARY, OBSERVATORY, RETURN_CHAPTER];

// Chapter and position of each stage of a grouped chapter: "1/4", "2/4"... and "chefe" on the boss stage.
export function buildStages(chapters: readonly ChapterSpec[]): StageDef[] {
  return chapters.flatMap(c => c.stages.map((s, i) => (
    c.grouped
      ? { ...s, chapter: c.name, part: s.kind === 'boss' ? 'chefe' : `${i + 1}/${c.stages.length}` }
      : { ...s }
  )));
}

// The grouped chapters with their stage range (from 1).
export function buildChapters(chapters: readonly ChapterSpec[]): ChapterDef[] {
  const out: ChapterDef[] = [];
  let n = 0;
  for (const c of chapters) {
    const first = n + 1;
    n += c.stages.length;
    if (c.grouped) out.push({ id: c.id, name: c.name, place: c.place, first, last: n });
  }
  return out;
}

export const STAGES: StageDef[] = buildStages(CHAPTER_LIST);
export const CHAPTERS: readonly ChapterDef[] = buildChapters(CHAPTER_LIST);
export const LAST_STAGE = STAGES.length;

// Stage from 1 to LAST_STAGE (values outside the range are clamped).
export function stageDef(stage: number): StageDef {
  return STAGES[Math.min(LAST_STAGE, Math.max(1, Math.floor(stage))) - 1];
}
