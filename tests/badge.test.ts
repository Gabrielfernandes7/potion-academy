import { describe, expect, it } from 'vitest';
import { weaknessBadge } from '../src/game/entities/badge';
import { ENEMY_TYPES, type EnemyKind } from '../src/game/entities/enemies/defs';
import { PROFILES } from '../src/game/entities/profiles';

const KINDS = Object.keys(ENEMY_TYPES) as EnemyKind[];

describe('weakness badge', () => {
  it('shows the first element that hurts the enemy', () => {
    expect(weaknessBadge('ghost')).toBe('water');
    expect(weaknessBadge('slime')).toBe('earth');
    expect(weaknessBadge('sentinel')).toBe('fire');
    expect(weaknessBadge('mole')).toBe('air');
  });

  it('whoever does no harm (rat, salamander) gets no badge', () => {
    expect(weaknessBadge('rat')).toBeNull();
    expect(weaknessBadge('salamander')).toBeNull();
  });

  it('every enemy that hurts has a badge, and it is truly a weakness of its profile', () => {
    for (const kind of KINDS) {
      const badge = weaknessBadge(kind);
      if (ENEMY_TYPES[kind].harmless) continue;
      expect(badge, kind).not.toBeNull();
      expect(PROFILES[kind].weak, kind).toContain(badge);
    }
  });
});
