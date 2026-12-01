// Persistence in localStorage.
// WARNING: the 'bombroo_owned' and stage keys cannot be renamed without a migration, or players lose their progress.
// 'bombroo_bank' (the OURO, which was removed from the game) is no longer read or written: old saves just leave it unused.

import { BOMB_ORDER, BombId } from './config';
import { STAGE_SCHEMA, migrateCompleted } from './game/stages/migration';
import { FORM_LESSONS, learnedAfter, type LessonForm } from './game/learning';
import type { FormId } from './game/forms/types';

// Version of the whole save format (the six keys together). The stage numbering has its own version
// (STAGES_SCHEMA_KEY). When changing a key's format, increase SAVE_VERSION and add the step to `SAVE_STEPS`.
export const SAVE_VERSION = 1;
const SAVE_VERSION_KEY = 'bombroo_save_version';
const OWNED_KEY = 'bombroo_owned';
const STAGES_KEY = 'bombroo_stages_completed';
const STAGES_SCHEMA_KEY = 'bombroo_stages_schema'; // version of the stage numbering (game/stages/migration.ts)
const FORMS_KEY = 'bombroo_forms'; // learned transformations (new key; fire is innate)
const ARENA_KEY = 'bombroo_arena_wins'; // bosses already beaten in the Arena (new key; does not touch the old progress)

// Validators for the saved data: the JSON may come corrupted, from an old version or edited by hand. Each returns only
// what is valid and discards the rest (unknown identifiers, wrong types, duplicates).
export function cleanStrings(raw: unknown, allowed?: readonly string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const x of raw) if (typeof x === 'string' && (!allowed || allowed.includes(x)) && !out.includes(x)) out.push(x);
  return out;
}

export function cleanStageList(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (const x of raw) if (Number.isInteger(x) && x >= 1 && x <= 999 && !out.includes(x)) out.push(x);
  return out;
}

/** Progress in a single shape: potions, stages (in the current numbering), learned forms and bosses beaten in the Arena. */
export interface SaveData {
  owned: BombId[];
  stages: number[];
  forms: string[];
  arena: string[];
}

export const Storage = {
  get<T>(k: string, def: T): T {
    try {
      const v = localStorage.getItem(k);
      return v === null ? def : (JSON.parse(v) as T);
    } catch {
      return def;
    }
  },
  set(k: string, v: unknown): void {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      // localStorage unavailable (private mode, full quota): the game goes on without persisting.
    }
  },
};

// The save is loaded (and migrated) the first time someone uses it, not when the module is imported: that way the tests
// prepare localStorage beforehand and importing `storage.ts` writes nothing.
let owned: BombId[] = [];
let loaded = false;

// SAVE_STEPS[v] takes the save from version v to v + 1. Today only version 1 exists (version 0 is the save from before it
// existed, which has the same format): step 0 only stamps it. See also game/stages/migration.ts, for the stages.
const SAVE_STEPS: Record<number, () => void> = {
  0: () => {},
};

function loadSave(): void {
  if (loaded) return;
  loaded = true;
  owned = cleanStrings(Storage.get<unknown>(OWNED_KEY, ['normal']), BOMB_ORDER) as BombId[];
  if (!owned.includes('normal')) owned.push('normal');
  migrateStageProgress();
  stampSaveVersion();
}

// A save newer than this game (higher version) stays as it is: we neither migrate nor downgrade what we do not know.
function stampSaveVersion(): void {
  const stored = Storage.get<unknown>(SAVE_VERSION_KEY, 0);
  const version = typeof stored === 'number' && Number.isInteger(stored) && stored >= 0 ? stored : 0;
  if (version >= SAVE_VERSION) return;
  for (let v = version; v < SAVE_VERSION; v++) SAVE_STEPS[v]();
  Storage.set(SAVE_VERSION_KEY, SAVE_VERSION);
}

/** Tests only: forgets what was loaded, to read localStorage again. */
export function resetSaveCache(): void {
  loaded = false;
  owned = [];
}

export function hasBombType(t: BombId): boolean {
  loadSave();
  return owned.includes(t);
}

// The potion now belongs to Roo (learned on the journey, at no cost).
export function grantBombType(t: BombId): void {
  if (hasBombType(t)) return;
  owned.push(t);
  Storage.set(OWNED_KEY, owned);
}

// Tracking of completed stages. The stage numbering is versioned: if the game inserted stages since
// last time, the saved progress is renumbered once, on load.
function migrateStageProgress(): void {
  const version = Storage.get<unknown>(STAGES_SCHEMA_KEY, null);
  if (version === STAGE_SCHEMA) return;
  const list = cleanStageList(Storage.get<unknown>(STAGES_KEY, []));
  Storage.set(STAGES_KEY, migrateCompleted(list, typeof version === 'number' ? version : 1));
  Storage.set(STAGES_SCHEMA_KEY, STAGE_SCHEMA);
}

export function isStageCompleted(stage: number): boolean {
  loadSave();
  const completed = cleanStageList(Storage.get<unknown>(STAGES_KEY, []));
  return completed.includes(stage);
}

export function markStageCompleted(stage: number): void {
  loadSave();
  const completed = cleanStageList(Storage.get<unknown>(STAGES_KEY, []));
  if (!completed.includes(stage)) {
    completed.push(stage);
    Storage.set(STAGES_KEY, completed);
  }
  const learned = learnedAfter(stage);
  if (learned) grantBombType(learned);
}

// Training Arena wins: store only the id of each boss beaten (opens its page in the Manuscript).
export function arenaWins(): string[] {
  loadSave();
  return cleanStrings(Storage.get<unknown>(ARENA_KEY, []));
}

export function markArenaWin(boss: string): void {
  loadSave();
  const wins = arenaWins();
  if (!wins.includes(boss)) {
    wins.push(boss);
    Storage.set(ARENA_KEY, wins);
  }
}

// Transformations: fire is innate. The others are learned in the stage lesson (game/learning.ts) and are
// stored; whoever already completed the lesson stage counts as having learned it (old saves lose nothing).
export function knowsForm(f: FormId): boolean {
  loadSave();
  if (f === 'fire') return true;
  if (cleanStrings(Storage.get<unknown>(FORMS_KEY, [])).includes(f)) return true;
  return isStageCompleted(FORM_LESSONS[f as LessonForm].stage);
}

export function learnForm(f: FormId): void {
  loadSave();
  if (f === 'fire') return;
  const have = cleanStrings(Storage.get<unknown>(FORMS_KEY, []));
  if (have.includes(f)) return;
  have.push(f);
  Storage.set(FORMS_KEY, have);
}

/** A copy of the current progress (already migrated to the current stage numbering). */
export function snapshotSave(): SaveData {
  loadSave();
  return {
    owned: [...owned],
    stages: cleanStageList(Storage.get<unknown>(STAGES_KEY, [])),
    forms: cleanStrings(Storage.get<unknown>(FORMS_KEY, [])),
    arena: cleanStrings(Storage.get<unknown>(ARENA_KEY, [])),
  };
}

/**
 * Merges a progress into the current one (union: nothing the player already has is lost). `data` must be in the current
 * stage numbering and already validated (see saveFile.ts). Returns how many new items came in.
 */
export function mergeSave(data: SaveData): number {
  loadSave();
  const before = snapshotSave();
  const union = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])];
  owned = union(before.owned, data.owned).sort((a, b) => BOMB_ORDER.indexOf(a) - BOMB_ORDER.indexOf(b));
  const stages = union(before.stages, data.stages).sort((a, b) => a - b);
  const forms = union(before.forms, data.forms);
  const arena = union(before.arena, data.arena);
  Storage.set(OWNED_KEY, owned);
  Storage.set(STAGES_KEY, stages);
  Storage.set(STAGES_SCHEMA_KEY, STAGE_SCHEMA);
  Storage.set(FORMS_KEY, forms);
  Storage.set(ARENA_KEY, arena);
  return (owned.length - before.owned.length) + (stages.length - before.stages.length)
    + (forms.length - before.forms.length) + (arena.length - before.arena.length);
}
