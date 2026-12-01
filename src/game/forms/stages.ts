// Timing and stages of the transformations (pure). All forms last the same and cool down in 4 stages.
import type { FormStage } from './types';

export const FORM_MS = 20000; // was 12 s; went up to 16 s (+33%) and now 20 s (+25%): the power limit, in one place
export const FORM_STAGES = 4;
export const FORM_COOLDOWN_MS = 25000; // cooldown after the form ends (test value)
const STEP_MS = FORM_MS / FORM_STAGES;

/** Transformation stage for the time left: 4 at the start, 0 when it ends. */
export function formStage(remainingMs: number): FormStage {
  if (remainingMs <= 0) return 0;
  return Math.min(FORM_STAGES, Math.ceil(remainingMs / STEP_MS)) as FormStage;
}
