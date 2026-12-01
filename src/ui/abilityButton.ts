// The ability touch button (X) changes its name with the form: HABILIDADE, LABAREDA, BOLHA, MURO or SOPRO.
export const NO_FORM_LABEL = 'HABILIDADE';

export function setAbilityLabel(label: string): void {
  const el = document.getElementById('ability-btn');
  if (el && el.textContent !== label) el.textContent = label;
}

// The second ability button (C): only appears when the active form has one (RAIZ, SALTO).
export function setAbility2Label(label: string | null): void {
  const el = document.getElementById('ability2-btn');
  if (!el) return;
  el.hidden = label === null;
  if (label !== null && el.textContent !== label) el.textContent = label;
}

// The defense button (V): appears with any active form (ESCUDO, BOLHA, CÍRCULO, VENTO).
export function setDefenseLabel(label: string | null): void {
  const el = document.getElementById('defense-btn');
  if (!el) return;
  el.hidden = label === null;
  if (label !== null && el.textContent !== label) el.textContent = label;
}
