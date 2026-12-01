import { describe, expect, it } from 'vitest';
import { chooseMove, nextLastDir } from '../src/game/playerInput';

const none = { up: false, down: false, left: false, right: false };

describe('nextLastDir', () => {
  it('the just-pressed arrow becomes the last direction', () => {
    expect(nextLastDir({ x: 0, y: 0 }, { ...none, left: true })).toEqual({ x: -1, y: 0 });
    expect(nextLastDir({ x: 0, y: 0 }, { ...none, down: true })).toEqual({ x: 0, y: 1 });
  });
  it('with no new arrow, keeps the previous one', () => {
    expect(nextLastDir({ x: 1, y: 0 }, none)).toEqual({ x: 1, y: 0 });
  });
});

describe('chooseMove', () => {
  it('nothing held: no step', () => {
    expect(chooseMove({ x: 1, y: 0 }, none)).toBeNull();
  });
  it('follows the last direction if it is still held, even with another arrow', () => {
    expect(chooseMove({ x: 1, y: 0 }, { ...none, up: true, right: true })).toEqual({ x: 1, y: 0 });
  });
  it('if the last one was released, the other held one counts', () => {
    expect(chooseMove({ x: 1, y: 0 }, { ...none, down: true })).toEqual({ x: 0, y: 1 });
  });
});
