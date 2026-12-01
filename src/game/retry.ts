// Restart on losing (pure, testable): the campaign goes back to the stage where Roo lost; the Arena restarts the fight
// (the boss duel, the same duel; and the same locked transformation, if there was one).
import type { FormId } from './forms/types';
import type { BossId } from './stages/types';
import type { StageData } from './types';

export function retryData(stage: number, arena: BossId | null, arenaStage: number, duel: BossId | null = null, form: FormId | null = null): StageData {
  if (!arena) return { stage };
  if (duel) return { stage: arenaStage, arena, duel };
  return form ? { stage: arenaStage, arena, form } : { stage: arenaStage, arena };
}
