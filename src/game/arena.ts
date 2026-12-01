// Training Arena (pure, testable): fight the bosses whenever you like, without touching the campaign. Each fight is a
// boss stage built on the fly (ARENA_STAGE = 0, outside STAGES), with plenty of time and all potions
// unlocked. Winning only records the boss as beaten (opens its page in the Manuscript).
import type { BlockStyle } from './stages/blockStyles';
import { CHEST_RICH } from './stages/chests';
import type { BossId, StageDef, StageTheme } from './stages/types';
import { BOSS_DEFS, BOSS_IDS, bossIdleTexture } from './entities/bosses/defs';
import type { EntityId } from './entities/profiles';
import { DUEL_MS } from './duel';
import { LAST_STAGE } from './stages/index';

/** The Arena opens only after the campaign is finished (the last stage completed). */
export function isArenaUnlocked(isCompleted: (stage: number) => boolean): boolean {
  return isCompleted(LAST_STAGE);
}

export const ARENA_STAGE = 0;
export const ARENA_TIME_MS = 600000; // 10 min: training has no hurry

export interface ArenaBoss {
  id: BossId;
  name: string;
  profile: EntityId;
  place: string; // where it comes from
  tip: string; // how to fight it
  sprite: string; // texture shown on the card
  theme: StageTheme;
  block: BlockStyle;
}

// The list comes from the boss registry (entities/bosses/defs.ts): a new boss shows up here on its own.
export const ARENA_BOSSES: readonly ArenaBoss[] = BOSS_IDS.map(id => {
  const d = BOSS_DEFS[id];
  return { id, profile: d.profile, sprite: bossIdleTexture(id), ...d.arena };
});

export function arenaBoss(id: string): ArenaBoss | undefined {
  return ARENA_BOSSES.find(b => b.id === id);
}

/** The Arena boss stage: no door, no common enemies, and with the floor and block of the boss's home. */
export function arenaStageDef(id: BossId): StageDef {
  const b = arenaBoss(id);
  if (!b) throw new Error(`Chefe fora da Arena: ${id}`);
  return {
    kind: 'boss', boss: b.id, name: b.name.toUpperCase(), place: 'Arena de Treino',
    story: `Treino contra ${b.name}. Nada aqui conta para a jornada.`, tip: b.tip,
    chest: CHEST_RICH, time: ARENA_TIME_MS, blockChance: 0.4, door: false, enemies: [],
    theme: b.theme, block: b.block, track: b.id === 'belladonna' ? 'belladona' : 'duelo', chapter: 'ARENA',
  };
}

/** The duel stage: the first boss provides the floor and block; the time is the duel's (game/duel.ts). */
export function duelStageDef(a: BossId, b: BossId): StageDef {
  const first = arenaStageDef(a);
  const second = arenaBoss(b);
  if (!second) throw new Error(`Chefe fora da Arena: ${b}`);
  const names = `${arenaBoss(a)?.name ?? a} contra ${second.name}`;
  return {
    ...first, name: 'DUELO', place: 'Arena de Treino', time: DUEL_MS,
    story: `${names}. A Roo só assiste: vence quem não cair e, no fim do tempo, quem tiver mais vida.`,
    tip: undefined,
  };
}
