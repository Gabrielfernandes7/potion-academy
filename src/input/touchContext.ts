// Which touch buttons appear now (pure, testable). Beginners see only the essentials:
// walk, POÇÃO, TRANSFORMAR and PAUSA. The others come in when they are useful (issue #18).

export interface TouchContext {
  formActive: boolean; // Roo is transformed
  hasRemote: boolean; // has already learned the Air potion (the only one detonated by hand)
  ownedPotions: number; // how many potions Roo already has
}

export interface TouchButtonsShown {
  detonate: boolean;
  ability: boolean;
  cycle: boolean;
}

export function touchButtonsShown(c: TouchContext): TouchButtonsShown {
  return {
    detonate: c.hasRemote, // DETONAR only does something with the Air potion
    ability: c.formActive, // the ability only exists when transformed (the 2nd one and the defense already followed this)
    cycle: c.ownedPotions > 1, // with only one potion, there is nothing to cycle
  };
}
