import { describe, expect, it } from 'vitest';
import { timerView } from '../src/game/hudState';

// the HUD key uses the timer view: different milliseconds with the same number on screen do not redraw
describe('HUD key and timer', () => {
  it('two instants in the same second have the same view', () => {
    expect(timerView(12_100)).toEqual(timerView(12_900));
  });
  it('the turn of a second changes the view', () => {
    expect(timerView(12_001)).not.toEqual(timerView(12_000));
  });
  it('time overflow (zero and negative) stays distinguishable from the warning', () => {
    expect(timerView(0).overtime).toBe(true);
    expect(timerView(5_000).overtime).toBe(false);
  });
});
