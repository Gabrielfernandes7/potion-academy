// Reaction between potions: what happens when one potion's explosion reaches another armed potion.
// Pure rule (no Phaser), to test and to change in one place only. See docs/06-decisoes.md.
//
// - Fire ignites: a fire explosion detonates the potions it reaches.
// - Water extinguishes: a water explosion neutralizes an armed fire potion (it dissolves into steam, without
//   exploding). The water explosion still hurts whoever is in the way.
// - Earth is stable: it is never ignited or neutralized; it only explodes by its own fuse.
// - Water, earth and air do not ignite other potions.
import type { ElementId } from '../config';

export type ChainOutcome = 'trigger' | 'neutralize' | 'ignore';

export function chainOutcome(source: ElementId, target: ElementId): ChainOutcome {
  if (target === 'earth') return 'ignore';
  if (source === 'water' && target === 'fire') return 'neutralize';
  if (source === 'fire') return 'trigger';
  return 'ignore';
}
