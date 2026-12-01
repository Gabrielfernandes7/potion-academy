// The weakness badge (pure): which element appears on the little badge over each enemy. It is the first in the
// profile's weakness list (profiles.ts). Whoever does no harm (rat, salamander) gets no badge: it is not a threat.
import type { ElementId } from '../../config';
import { ENEMY_TYPES, type EnemyKind } from './enemies/defs';
import { PROFILES } from './profiles';

export function weaknessBadge(kind: EnemyKind): ElementId | null {
  if (ENEMY_TYPES[kind].harmless) return null;
  return PROFILES[kind].weak[0] ?? null;
}
