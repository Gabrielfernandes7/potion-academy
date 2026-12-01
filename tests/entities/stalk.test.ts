// Issue #17: the frog chases Roo when Roo is close, and only then. A pure rule (enemyRules.stalkDir) and the balance
// math: Roo must be able to escape it by walking, and it must reach Roo if Roo stands still.
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../src/config';
import { ENEMY_TYPES } from '../../src/game/entities/enemies/defs';
import { STALK_NOTICE_DISTANCE, stalkDir } from '../../src/game/entities/enemies/enemyRules';

const open = () => true;

describe('short chase (stalkDir)', () => {
  it('the frog is the only one that chases; the others stay as they were', () => {
    expect(ENEMY_TYPES.frog.behavior).toBe('stalk');
    expect(ENEMY_TYPES.ghost.behavior).toBe('wander');
    expect(ENEMY_TYPES.slime.behavior).toBe('wander');
  });

  it('far away (more than 2 tiles) it does not chase: returns null and the frog wanders at random', () => {
    expect(stalkDir({ x: 5, y: 5 }, { x: 8, y: 5 }, open)).toBeNull();
    expect(stalkDir({ x: 5, y: 5 }, { x: 7, y: 7 }, open)).toBeNull();
  });

  it('close (up to 2 tiles) it takes the step that gets closer, toward Roo', () => {
    expect(stalkDir({ x: 5, y: 5 }, { x: 7, y: 5 }, open)).toEqual({ x: 1, y: 0 });
    expect(stalkDir({ x: 5, y: 5 }, { x: 4, y: 4 }, open)).not.toBeNull();
    const d = stalkDir({ x: 5, y: 5 }, { x: 4, y: 4 }, open);
    // the step reduces the distance to Roo (Manhattan)
    expect(Math.abs(5 + (d?.x ?? 0) - 4) + Math.abs(5 + (d?.y ?? 0) - 4)).toBeLessThan(2);
  });

  it('if the tile toward Roo is blocked by a wall, it looks for another way or gives up', () => {
    // Roo is 2 tiles to the right; the middle tile is blocked: it does not pass through
    const blocked = (x: number, y: number) => !(x === 6 && y === 5);
    expect(stalkDir({ x: 5, y: 5 }, { x: 7, y: 5 }, blocked)).toBeNull();
    // if only the vertical is free, it does not get closer (the distance does not drop): it stays
    const onlyUp = (x: number, y: number) => x === 5 && y === 4;
    expect(stalkDir({ x: 5, y: 5 }, { x: 7, y: 5 }, onlyUp)).toBeNull();
  });

  it('the reach is a rule constant (2 tiles) and can be changed in the test', () => {
    expect(STALK_NOTICE_DISTANCE).toBe(2);
    expect(stalkDir({ x: 5, y: 5 }, { x: 8, y: 5 }, open, 3)).toEqual({ x: 1, y: 0 });
  });
});

describe('chasing frog balance', () => {
  it('Roo, walking, always escapes the frog: it is slower than Roo', () => {
    // Roo without power-ups takes baseMoveDuration per tile; the frog takes moveInterval per step.
    // At top speed Roo gets even faster (see game/movement.ts), so the margin only grows.
    expect(ENEMY_TYPES.frog.moveInterval).toBeGreaterThan(CONFIG.baseMoveDuration * 2);
  });

  it('standing still for 2 s (the Fire fuse), the frog takes at least 2 steps: waiting near it is the risk', () => {
    const fuseMs = 2000;
    expect(Math.floor(fuseMs / ENEMY_TYPES.frog.moveInterval)).toBeGreaterThanOrEqual(2);
  });
});
