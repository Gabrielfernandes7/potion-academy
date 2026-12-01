import { LAST_STAGE } from './index';
// Map rules (pure, testable): which stages are unlocked and which is Roo's next one.

type Completed = (stage: number) => boolean;

// Unlocked stage: the first, or the one after a won stage (whoever already passed a stage does not lose it).
export function isStageUnlocked(stage: number, completed: Completed, last = LAST_STAGE): boolean {
  if (stage <= 1) return true;
  for (let s = stage - 1; s <= last; s++) if (completed(s)) return true;
  return false;
}

// The stage ahead of Roo: the first not yet won (or the last, if everything was won).
export function currentStage(completed: Completed, last = LAST_STAGE): number {
  for (let s = 1; s <= last; s++) if (!completed(s)) return s;
  return last;
}
