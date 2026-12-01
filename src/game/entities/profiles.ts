// Character table: main attribute, life, weaknesses, resistances and immunities.
// It is the only place to tune the balance between elements and characters (the calculation rule lives in damage.ts).
// For a new character: add the id to EntityId and a line to PROFILES; the test in
// tests/entities/damage.test.ts checks the table's consistency.
import type { DamageProfile } from './damage';

export type EntityId = 'frog' | 'ghost' | 'flower' | 'lantern' | 'clock' | 'mole' | 'owl' | 'slime' | 'sentinel' | 'rat' | 'salamander' | 'belladonna' | 'mandrake' | 'chimera' | 'roo' | 'lion' | 'ouroboros';

// Who teaches each rule to the player: the frog (water, earth), the ghost (holy water), the flower (fire)...
export const PROFILES: Record<EntityId, DamageProfile> = {
  frog:       { element: 'water', maxHp: 6,  weak: ['earth'],        resist: ['water'],         immune: [] },
  ghost:      { element: 'air',   maxHp: 6,  weak: ['water'],        resist: ['air'],           immune: ['earth'] },
  flower:     { element: 'earth', maxHp: 10, weak: ['fire'],         resist: ['earth'],         immune: ['water'] },
  // Living lantern: an oil-lamp flame, water puts it out; fire does not hurt it.
  lantern:    { element: 'fire',  maxHp: 6,  weak: ['water'],        resist: [],                immune: ['fire'] },
  // Copper clock: a bronze automaton; water rusts it, earth (what it is made of) does not touch it.
  clock:      { element: 'earth', maxHp: 10, weak: ['water'],        resist: ['fire'],          immune: ['earth'] },
  // Salt mole: lives underground; air pulls it out of the hole. Earth does not touch it.
  mole:       { element: 'earth', maxHp: 8,  weak: ['air'],          resist: [],                immune: ['earth'] },
  // Scriptorium owl: a bird of the air; earth brings it down (weighs it down).
  owl:        { element: 'air',   maxHp: 6,  weak: ['earth'],        resist: ['air'],           immune: [] },
  // Mercury slime: the mercury that escaped the cauldron; earth pins it, fire splits it in two (see EnemySystem).
  slime:      { element: 'water', maxHp: 8,  weak: ['earth'],        resist: [],                immune: ['water'] },
  // Wax sentinel: armor of candle wax; fire melts it (a lot), earth is resisted.
  sentinel:   { element: 'earth', maxHp: 14, weak: ['fire'],         resist: ['earth'],         immune: [] },
  // Barn rat: small and fast; fire scares it off for good. It does not hurt.
  rat:        { element: 'earth', maxHp: 3,  weak: ['fire'],         resist: [],                immune: [] },
  // Cauldron salamander: a friend, it warms Roo. Water puts it out. It does not hurt.
  salamander: { element: 'fire',  maxHp: 8,  weak: ['water'],        resist: [],                immune: ['fire'] },
  belladonna: { element: 'earth', maxHp: 20, weak: ['fire', 'air'],  resist: ['water', 'earth'], immune: [] },
  mandrake:   { element: 'earth', maxHp: 28, weak: ['fire'],         resist: ['earth', 'water'], immune: [] },
  // Roo: fire hurts most (including Roo's own potions); water, least. 24 points = 6 neutral hits.
  roo:        { element: 'water', maxHp: 24, weak: ['fire'],         resist: ['water'],        immune: [] },
  // Green Lion: the universal solvent, which devours the sun (gold). Earth (salt, which it has already dissolved) does not touch it;
  // air, the quintessence it cannot dissolve, hurts it a lot; water dilutes it.
  lion:       { element: 'earth', maxHp: 28, weak: ['air'],          resist: ['water'],        immune: ['earth'] },
  // Ouroboros: the serpent of the cycle. The weakness is NOT fixed: it rotates through the four elements (see bosses/ouroboros/rules.ts);
  // so the table has no weakness or immunity and the damage comes from the cycle rule.
  ouroboros:  { element: 'air',   maxHp: 40, weak: [],               resist: [],                immune: [] },
  // Mercury Chimera: liquid, water runs off it; earth pins it. Fire and air hurt normally. Life 28 (was 24): the boss duel showed it was the most fragile.
  chimera:    { element: 'water', maxHp: 28, weak: ['earth'],        resist: [],                immune: ['water'] },
};
