import { describe, expect, it } from 'vitest';
import { TouchInput } from '../src/input/touch';

describe('TouchInput', () => {
  it('direction: "just pressed" is consumed once; holding continues', () => {
    const t = new TouchInput();
    t.press('left');
    expect(t.held.left).toBe(true);
    expect(t.consumeDir('left')).toBe(true);
    expect(t.consumeDir('left')).toBe(false);
    expect(t.held.left).toBe(true);
    t.release('left');
    expect(t.held.left).toBe(false);
  });

  it('actions are one-shot and consumed once', () => {
    const t = new TouchInput();
    t.press('bomb');
    expect(t.consumeAction('bomb')).toBe(true);
    expect(t.consumeAction('bomb')).toBe(false);
    t.press('pause');
    t.clearJust();
    expect(t.consumeAction('pause')).toBe(false);
  });

  it('activity wakes the character and is consumed on query', () => {
    const t = new TouchInput();
    expect(t.consumeActivity()).toBe(false);
    t.press('detonate');
    expect(t.consumeActivity()).toBe(true);
    expect(t.consumeActivity()).toBe(false);
  });

  it('anyHeld e releaseAll', () => {
    const t = new TouchInput();
    t.press('up');
    t.press('right');
    expect(t.anyHeld).toBe(true);
    t.releaseAll();
    expect(t.anyHeld).toBe(false);
  });

  it('a quick tap (finger lifts before the frame) still counts as a step', () => {
    const t = new TouchInput();
    t.press('right');
    t.release('right');
    expect(t.held.right).toBe(true); // the game still reads the touch this frame
    expect(t.consumeDir('right')).toBe(true);
    t.clearJust();
    expect(t.held.right).toBe(false); // releases at the end of the frame
  });

  it('touching again cancels the delayed release', () => {
    const t = new TouchInput();
    t.press('left');
    t.release('left');
    t.press('left');
    t.clearJust();
    expect(t.held.left).toBe(true);
  });
});
