import { describe, expect, it } from 'vitest';
import {
  MAX_CARRY_MS, advanceStep, beginStep, facingFor, lerp, moveDurationMs, tileCenter, walkTimeScale,
} from '../src/game/movement';

describe('velocidade', () => {
  it('without speed, the tile takes the base time', () => {
    expect(moveDurationMs(300, 0)).toBe(300);
  });

  it("each speed point shortens the tile by 12%, gradually", () => {
    expect(moveDurationMs(260, 1)).toBeCloseTo(260 / 1.12, 6);
    expect(moveDurationMs(260, 2)).toBeCloseTo(260 / 1.24, 6);
  });
});

describe('passo', () => {
  it('advances in proportion to time and does not finish before the length', () => {
    const tick = advanceStep(beginStep(0, 200), 100);
    expect(tick.t).toBeCloseTo(0.5, 6);
    expect(tick.finished).toBe(false);
  });

  it('on finishing, the excess goes to the next step', () => {
    const tick = advanceStep(beginStep(0, 200), 230);
    expect(tick.finished).toBe(true);
    expect(tick.t).toBe(1);
    expect(tick.state.carry).toBe(30);
    expect(beginStep(tick.state.carry, 200).elapsed).toBe(30);
  });

  it('the excess is limited to MAX_CARRY_MS (no jump after a long pause)', () => {
    const tick = advanceStep(beginStep(0, 200), 900);
    expect(tick.state.carry).toBe(MAX_CARRY_MS);
  });

  it('walking in a straight line keeps the speed: the leftover time is used', () => {
    // 10 frames of 50 ms (500 ms) with 200 ms tiles: 2 full tiles and 100 ms into the third
    let state = beginStep(0, 200);
    let finished = 0;
    for (let i = 0; i < 10; i++) {
      const tick = advanceStep(state, 50);
      if (tick.finished) {
        finished++;
        state = beginStep(tick.state.carry, 200);
      } else {
        state = tick.state;
      }
    }
    expect(finished).toBe(2);
    expect(state.elapsed).toBe(100);
  });
});

describe('interpolation and animation', () => {
  it('lerp goes from `from` to `to` according to t', () => {
    expect(lerp(0, 40, 0)).toBe(0);
    expect(lerp(0, 40, 0.5)).toBe(20);
    expect(lerp(0, 40, 1)).toBe(40);
  });

  it('tileCenter points to the middle of the tile', () => {
    expect(tileCenter(2, 40)).toBe(100);
  });

  it('walking: a 4-frame cycle every 2 tiles (at 300 ms per tile, 12 frames/s)', () => {
    expect(walkTimeScale(300)).toBeCloseTo(4 / (2 * 0.3) / 12, 6);
  });
});

describe('direction', () => {
  it('each axis sets the facing', () => {
    expect(facingFor(-1, 0, 'down')).toBe('left');
    expect(facingFor(1, 0, 'down')).toBe('right');
    expect(facingFor(0, -1, 'down')).toBe('up');
    expect(facingFor(0, 1, 'up')).toBe('down');
  });

  it('standing still keeps the previous facing', () => {
    expect(facingFor(0, 0, 'left')).toBe('left');
  });
});
