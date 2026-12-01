// Roo's movement (pure, no Phaser). MainScene walks tile by tile: the time left over on reaching
// a tile (`carry`) goes to the next step, so walking in a straight line has constant speed.
import type { Facing } from './types';

// How much extra time can be carried from one step to the next (avoids a jump after a long pause).
export const MAX_CARRY_MS = 34;

// Gradual speed: each speed point shortens the tile by 12% (before, 55%, and the first
// power-up already felt like another character).
export const SPEED_STEP = 0.12;

export function moveDurationMs(baseMs: number, speedUp: number): number {
  return baseMs / (1 + speedUp * SPEED_STEP);
}

export interface StepState {
  elapsed: number; // ms already walked in this step (includes what was left from the previous one)
  length: number; // total step duration
  carry: number; // ms left over at the end (they go to the next step)
}

export function beginStep(carry: number, length: number): StepState {
  return { elapsed: carry, length, carry: 0 };
}

export interface StepTick {
  t: number; // progress from 0 to 1
  finished: boolean;
  state: StepState;
}

// Advances the step by `delta` ms. On finishing, stores the (limited) excess in `carry`.
export function advanceStep(state: StepState, delta: number): StepTick {
  const elapsed = state.elapsed + delta;
  const t = Math.min(1, elapsed / state.length);
  if (t < 1) return { t, finished: false, state: { ...state, elapsed } };
  const carry = Math.min(elapsed - state.length, MAX_CARRY_MS);
  return { t, finished: true, state: { elapsed, length: state.length, carry } };
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

// Walk animation speed: a 4-frame cycle every 2 tiles (left and right step).
export function walkTimeScale(stepLengthMs: number): number {
  return 4 / (2 * (stepLengthMs / 1000)) / 12;
}

// Direction faced after trying to walk. Standing still (0,0) keeps the previous direction.
export function facingFor(dx: number, dy: number, previous: Facing): Facing {
  if (dx < 0) return 'left';
  if (dx > 0) return 'right';
  if (dy < 0) return 'up';
  if (dy > 0) return 'down';
  return previous;
}

// Center, in pixels, of a grid tile.
export function tileCenter(gridCoord: number, tile: number): number {
  return gridCoord * tile + tile / 2;
}
