// The template of a Roo transformation (pure, no Phaser). Each form is data (FormDef) plus, if needed,
// its own rules (fire.ts, water.ts). There is a single state machine (RooForm.ts): to create a new form,
// see docs/16-guia-de-extensao.md.
import type { ElementId } from '../../config';
import type { DamageProfile } from '../entities/damage';

export type FormId = 'fire' | 'water' | 'earth' | 'air';
export type FormStage = 0 | 1 | 2 | 3 | 4;

/** The form's ability (X key): spends a chunk of the transformation itself and has a cooldown. */
export interface FormAbility {
  id: 'flame' | 'bubble' | 'salt' | 'gust' | 'root' | 'leap' | 'nova' | 'puddle';
  name: string;
  short: string; // short touch button label
  costMs: number;
  cooldownMs: number;
  range: number; // tiles ahead
}

/** The form's defense (V key): reduces damage for a while. See forms/defense.ts. */
export interface FormDefense {
  id: 'embers' | 'bubble' | 'salt-ring' | 'whirl';
  name: string;
  short: string; // short touch button label
  costMs: number; // transformation time it spends
  cooldownMs: number;
  guardMs: number; // quanto tempo a defesa dura
  reduce: number; // fraction of the damage it cuts
}

export interface FormDef {
  id: FormId;
  name: string;
  element: ElementId; // the form's attribute
  /** Roo's damage profile at that stage (what hurts Roo changes with the form). */
  profile(stage: FormStage): DamageProfile;
  /** Damage bonus of the element's own potions at peak (0.5 = +50%); drops at each stage. */
  boost: number;
  ability: FormAbility;
  /** The second ability (C key), if the form has one: Ember Wave (fire), Puddle (water), Root (earth) and Wind Leap (air). */
  ability2?: FormAbility;
  /** The defense (V key): every form has one. */
  defense: FormDefense;
}
