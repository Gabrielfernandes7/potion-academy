// Passage between stages (pure, no Phaser): what Roo carries into the next stage and what happens
// on reaching the door. It used to live in MainScene; now a mistake here is caught by the test, not by the game.
import type { BombId } from '../config';
import { createUpgrades, cloneUpgrades, type Upgrades } from './upgrades';
import type { Carry } from './types';

export interface CarriedState {
  hp: number;
  upgrades: Upgrades;
  speedUp: number;
  bombType: BombId;
}

// Initial stage state: the stage 1 default, or what came from the previous stage.
export function startingState(carry: Carry | undefined, maxHp: number): CarriedState {
  if (!carry) {
    return { hp: maxHp, upgrades: createUpgrades(), speedUp: 0, bombType: 'normal' };
  }
  return {
    hp: carry.hp,
    upgrades: cloneUpgrades(carry.upgrades),
    speedUp: carry.speedUp,
    bombType: carry.bombType,
  };
}

// What leaves the finished stage: life (with the passage heal, never above the maximum), power-ups,
// the chosen flask. The upgrades are copied so the next stage does not share the object.
export function carryForward(
  now: { hp: number; upgrades: Upgrades; speedUp: number; bombType: BombId },
  heal: number,
  maxHp: number,
): Carry {
  return {
    hp: Math.min(maxHp, now.hp + heal),
    upgrades: cloneUpgrades(now.upgrades),
    speedUp: now.speedUp,
    bombType: now.bombType,
  };
}

// On reaching the door: on the last stage you win (the story closes); before that, move on to the next.
export type DoorOutcome = 'passage' | 'finish';

export function doorOutcome(stage: number, lastStage: number): DoorOutcome {
  return stage >= lastStage ? 'finish' : 'passage';
}
