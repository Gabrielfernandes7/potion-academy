// Entry point of the transformations (pure).
import type { ElementId } from '../../config';
import { PROFILES } from '../entities/profiles';
import type { DamageProfile } from '../entities/damage';
import { FORMS } from './registry';
import type { FormId, FormStage } from './types';

export * from './types';
export * from './stages';
export * from './fire';
export * from './water';
export * from './earth';
export * from './air';
export * from './defense';
export * from './RooForm';
export { FORMS, FORM_IDS, formForElement } from './registry';

/** Roo's damage profile in the given form and stage (without a form, the normal one). */
export function profileOf(form: FormId | null, stage: FormStage): DamageProfile {
  return form ? FORMS[form].profile(stage) : PROFILES.roo;
}

/** Multiplier of the form's element potions, by stage: 1.5 at peak, dropping 0.125 per stage. */
export function boostFactor(form: FormId | null, element: ElementId, stage: FormStage): number {
  if (!form) return 1;
  const def = FORMS[form];
  return element === def.element ? 1 + (def.boost * stage) / 4 : 1;
}

/** Damage of a Roo potion on a target: only those of the form's element get the bonus; never less than the base damage. */
export function boostedDamage(form: FormId | null, baseDamage: number, element: ElementId, stage: FormStage): number {
  if (baseDamage <= 0) return baseDamage;
  const f = boostFactor(form, element, stage);
  return f === 1 ? baseDamage : Math.max(baseDamage, Math.round(baseDamage * f));
}
