// Contract between the gameplay scene and the HUD scene (communication through Phaser events).
import type { BombId } from '../config';
import type { FormView } from './forms';
import type { GoalView } from './objective';

export const HUD_UPDATE = 'hud:update';
export const HUD_SELECT_BOMB = 'hud:select-bomb';

export interface HudState {
  hp: number;
  maxHp: number;
  gems: number;
  gemsForDoor: number;
  goal: GoalView; // the stage objective and how much is left (gems, braziers, time or enemies)
  blocks: number;
  bombsActive: number;
  bombsMax: number;
  timeLeftMs: number;
  selected: BombId;
  stage: number;
  boss: { hp: number; maxHp: number; name: string } | null;
  boss2?: { hp: number; maxHp: number; name: string } | null; // boss duel: the second boss
  form: FormView; // Roo's transformation: form, time, cooldown and ability
}

export interface TimerView {
  seconds: number;
  warning: boolean;
  overtime: boolean;
}

// Visual rules of the timer: warning in the last 20 s, overtime when it hits zero.
export function timerView(timeLeftMs: number): TimerView {
  const seconds = Math.max(0, Math.ceil(timeLeftMs / 1000));
  return {
    seconds,
    overtime: timeLeftMs <= 0,
    warning: timeLeftMs > 0 && seconds <= 20,
  };
}

// Flask dots: one per potion Roo can have at once; filled = already placed on the floor.
export function pipsView(active: number, max: number): boolean[] {
  const n = Math.max(0, Math.floor(max));
  return Array.from({ length: n }, (_, i) => i < active);
}

// How much of segment `i` (of `count`) is full, for a bar divided into steps (0 to 1).
export function segmentFill(ratio: number, i: number, count = 4): number {
  return Math.min(1, Math.max(0, ratio * count - i));
}
