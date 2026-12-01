import { describe, expect, it } from 'vitest';
import { EMPTY, BLOCK, WALL } from '../src/config';
import { canSpawnEnemyAt, countKind, enemyMoveOptions, MIN_SPAWN_DISTANCE, SpawnContext } from '../src/game/entities/enemies/enemyRules';
import { pickupAt, resolveRewardType, timeAfterBonus } from '../src/game/pickupRules';
import { SleepState, stepSleep } from '../src/game/sleepRules';

describe('enemy rules', () => {
  it('counts the enemies by kind', () => {
    const list = [{ kind: 'frog' as const }, { kind: 'ghost' as const }, { kind: 'frog' as const }];
    expect(countKind(list, 'frog')).toBe(2);
    expect(countKind(list, 'ghost')).toBe(1);
    expect(countKind(list, 'flower')).toBe(0);
  });

  const base: SpawnContext = {
    tile: EMPTY, door: { x: 11, y: 9 }, player: { x: 1, y: 1 }, enemyAt: false, bombAt: false,
  };

  it('only spawns on a free tile, far from Roo and the door', () => {
    expect(canSpawnEnemyAt(5, 5, base)).toBe(true);
    expect(canSpawnEnemyAt(5, 5, { ...base, tile: BLOCK })).toBe(false);
    expect(canSpawnEnemyAt(11, 9, base)).toBe(false);
    expect(canSpawnEnemyAt(1 + MIN_SPAWN_DISTANCE - 1, 1, base)).toBe(false);
    expect(canSpawnEnemyAt(1 + MIN_SPAWN_DISTANCE, 1, base)).toBe(true);
    expect(canSpawnEnemyAt(5, 5, { ...base, enemyAt: true })).toBe(false);
    expect(canSpawnEnemyAt(5, 5, { ...base, bombAt: true })).toBe(false);
  });

  const move = (over: Partial<Parameters<typeof enemyMoveOptions>[0]>) => enemyMoveOptions({
    from: { x: 3, y: 3 }, passWalls: false, door: { x: 99, y: 99 }, cols: 13, rows: 11,
    isFree: () => true, occupied: () => false, ...over,
  });

  it('only walks onto free tiles without another enemy', () => {
    expect(move({})).toHaveLength(4);
    expect(move({ isFree: (x, y) => !(x === 3 && y === 2) })).toHaveLength(3);
    expect(move({ occupied: (x, y) => x === 4 && y === 3 })).toHaveLength(3);
    expect(move({ isFree: () => false })).toEqual([]);
  });

  it('never steps on the door', () => {
    const opts = move({ door: { x: 3, y: 4 } });
    expect(opts).toHaveLength(3);
    expect(opts.some(([dx, dy]) => dx === 0 && dy === 1)).toBe(false);
  });

  it('the ghost passes through what blocks, but does not leave the room', () => {
    expect(move({ passWalls: true, isFree: () => false })).toHaveLength(4);
    // in the corner (1,1): left and up leave the room
    const corner = move({ from: { x: 1, y: 1 }, passWalls: true, isFree: () => false });
    expect(corner).toHaveLength(2);
    expect(corner).toEqual([[0, 1], [1, 0]]);
    expect(WALL).not.toBe(EMPTY);
  });
});

describe('item rules', () => {
  it('without a door, the rolled gem does not spawn (null)', () => {
    expect(resolveRewardType('gem', false)).toBeNull();
    expect(resolveRewardType('gem', true)).toBe('gem');
    expect(resolveRewardType('heart', false)).toBe('heart');
  });

  it('finds the item on the tile, if any', () => {
    const a = { gridX: 1, gridY: 1 };
    const b = { gridX: 2, gridY: 3 };
    expect(pickupAt([a, b], 2, 3)).toBe(b);
    expect(pickupAt([a, b], 5, 5)).toBeUndefined();
  });

  it('the clock never exceeds twice the stage time', () => {
    expect(timeAfterBonus(10_000, 15_000, 120_000)).toBe(25_000);
    expect(timeAfterBonus(230_000, 15_000, 120_000)).toBe(240_000);
  });
});

describe('Roo sleep', () => {
  const fresh = (): SleepState => ({ idleMs: 0, sleeping: false, zzzMs: 0 });

  it('sleeps after the idle time and lets out the first "z" on the next frame', () => {
    const s = fresh();
    expect(stepSleep(s, 500, false, 1000, 300)).toBeNull();
    expect(stepSleep(s, 500, false, 1000, 300)).toBe('sleep');
    expect(s.sleeping).toBe(true);
    expect(stepSleep(s, 16, false, 1000, 300)).toBe('zzz');
    expect(s.zzzMs).toBe(0);
    expect(stepSleep(s, 100, false, 1000, 300)).toBeNull();
    expect(stepSleep(s, 200, false, 1000, 300)).toBe('zzz');
  });

  it('atividade zera o tempo e acorda quem dorme', () => {
    const s = fresh();
    stepSleep(s, 1000, false, 1000, 300);
    expect(s.sleeping).toBe(true);
    expect(stepSleep(s, 16, true, 1000, 300)).toBe('wake');
    expect(s).toEqual({ idleMs: 0, sleeping: false, zzzMs: 0 });
    expect(stepSleep(s, 16, true, 1000, 300)).toBeNull();
  });
});
