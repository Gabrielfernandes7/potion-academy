// The transformation registry: one line per form. To create a new one, see docs/16-guia-de-extensao.md.
import { FIRE_FORM } from './fire';
import { WATER_FORM } from './water';
import { EARTH_FORM } from './earth';
import { AIR_FORM } from './air';
import type { FormDef, FormId } from './types';
import type { ElementId } from '../../config';

export const FORMS: Record<FormId, FormDef> = {
  fire: FIRE_FORM,
  water: WATER_FORM,
  earth: EARTH_FORM,
  air: AIR_FORM,
};

export const FORM_IDS = Object.keys(FORMS) as FormId[];

/** The form a potion element transforms into: the potion in hand chooses the transformation (T key). */
export function formForElement(element: ElementId): FormId | null {
  return FORM_IDS.find(id => FORMS[id].element === element) ?? null;
}
