// The transformation state machine (pure): one form at a time, 20 s, cooling down in 4 stages, with a
// shared cooldown after it ends, and the form's ability (X) spending a chunk of the time. What
// each form does is defined by FormDef (fire.ts, water.ts); here there is only time and state.
import type { ElementId } from '../../config';
import { FORM_COOLDOWN_MS, FORM_MS, formStage } from './stages';
import { FORMS } from './registry';
import type { FormDef, FormId, FormStage } from './types';

export class RooForm {
  private kind: FormId | null = null;
  private remaining = 0;
  private cooldown = 0;
  private abilityCd = 0;
  private ability2Cd = 0;
  private defenseCd = 0;
  private pinned = false; // the Arena can lock a form: it does not cool down or spend time (to test balance)

  /** The active form (or null). */
  get id(): FormId | null { return this.kind; }
  get def(): FormDef | null { return this.kind ? FORMS[this.kind] : null; }
  get active(): boolean { return this.remaining > 0; }
  get stage(): FormStage { return formStage(this.remaining); }
  get remainingMs(): number { return this.remaining; }
  get cooldownMs(): number { return this.cooldown; }
  get abilityCooldownMs(): number { return this.abilityCd; }
  get ability2CooldownMs(): number { return this.ability2Cd; }
  get defenseReady(): boolean { return this.active && this.defenseCd <= 0; }
  get ready(): boolean { return !this.active && this.cooldown <= 0; }
  get abilityReady(): boolean { return this.active && this.abilityCd <= 0; }
  /** Does the second ability (C key) exist in this form, and is it ready? */
  get ability2Ready(): boolean { return this.active && !!this.def?.ability2 && this.ability2Cd <= 0; }
  /** The element the form uses now (only its potions work while it lasts), or null. */
  get formElement(): ElementId | null { return this.active ? this.def?.element ?? null : null; }

  /** Transforms into the requested form, if possible (none active and no cooldown). Returns whether it transformed. */
  start(id: FormId): boolean {
    if (!this.ready) return false;
    this.kind = id;
    this.remaining = FORM_MS;
    this.abilityCd = 0;
    this.ability2Cd = 0;
    this.defenseCd = 0;
    return true;
  }

  /** The Arena locks the form at peak, with no end: time does not pass and abilities do not spend it. */
  pin(id: FormId): void {
    this.kind = id;
    this.remaining = FORM_MS;
    this.cooldown = 0;
    this.abilityCd = 0;
    this.ability2Cd = 0;
    this.defenseCd = 0;
    this.pinned = true;
  }

  get isPinned(): boolean { return this.pinned; }

  /** Form ability: only when transformed and off cooldown. Spends part of the transformation (may end it). */
  useAbility(): boolean {
    const d = this.def;
    if (!d || !this.abilityReady) return false;
    this.abilityCd = d.ability.cooldownMs;
    this.spend(d.ability.costMs);
    return true;
  }

  /** Defense (V): spends form time and starts the cooldown. Returns the defense, or null if not possible. */
  useDefense(): FormDef['defense'] | null {
    const d = this.def?.defense;
    if (!d || !this.defenseReady) return null;
    this.defenseCd = d.cooldownMs;
    this.spend(d.costMs);
    return d;
  }

  /** Second ability (C): like the first, with its own cooldown. Returns false if the form has none. */
  useAbility2(): boolean {
    const d = this.def?.ability2;
    if (!d || !this.ability2Ready) return false;
    this.ability2Cd = d.cooldownMs;
    this.spend(d.costMs);
    return true;
  }

  /** Spends transformation time; if it reaches zero, the form ends and the cooldown starts. */
  spend(ms: number): void {
    if (this.remaining <= 0 || this.pinned) return;
    this.remaining = Math.max(0, this.remaining - ms);
    if (this.remaining === 0) this.cooldown = FORM_COOLDOWN_MS;
  }

  tick(deltaMs: number): void {
    this.abilityCd = Math.max(0, this.abilityCd - deltaMs);
    this.ability2Cd = Math.max(0, this.ability2Cd - deltaMs);
    this.defenseCd = Math.max(0, this.defenseCd - deltaMs);
    if (this.remaining > 0) this.spend(deltaMs);
    else if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - deltaMs);
  }
}

export interface FormView {
  form: FormId | null; // a forma ativa
  active: boolean;
  stage: FormStage;
  ratio: number; // how much of the transformation is left (1 to 0)
  cooldownRatio: number; // how long until it can transform again (1 to 0)
  abilityReady: boolean;
  ability2Ready: boolean; // the C key ability (Root, Wind Leap)
  defenseReady: boolean; // the defense (V key) is ready
  guarding: boolean; // the defense is up now
  element: ElementId | null; // the form's element now (only that potion works)
}

/** What the HUD needs to know about the transformation. */
export function formView(f: RooForm): FormView {
  return {
    form: f.active ? f.id : null,
    active: f.active,
    stage: f.stage,
    ratio: f.active ? f.remainingMs / FORM_MS : 0,
    cooldownRatio: f.cooldownMs / FORM_COOLDOWN_MS,
    abilityReady: f.abilityReady,
    ability2Ready: f.ability2Ready,
    defenseReady: f.defenseReady,
    guarding: false, // RooFormSystem fills it in (the defense is game state, not part of the timing machine)
    element: f.formElement,
  };
}
