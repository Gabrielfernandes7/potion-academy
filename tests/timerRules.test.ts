import { describe, expect, it } from 'vitest';
import { stepOvertime } from '../src/game/timerRules';

describe('time-out damage', () => {
  it('stopped, it neither counts nor deals damage', () => {
    expect(stepOvertime(500, 1000, 1000, false)).toEqual({ timer: 500, hit: false });
  });
  it('counts without damage while it has not reached zero', () => {
    expect(stepOvertime(1000, 400, 1000, true)).toEqual({ timer: 600, hit: false });
  });
  it('deals damage on reaching zero and restarts the interval', () => {
    expect(stepOvertime(300, 300, 1000, true)).toEqual({ timer: 1000, hit: true });
    expect(stepOvertime(100, 500, 1000, true)).toEqual({ timer: 1000, hit: true });
  });
});
