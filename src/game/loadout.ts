// Which potions Roo can use now. In the campaign, only those learned on the journey (learning.ts); in the Arena,
// all of them. While a form lasts, only its element's potion works (Water Roo only uses water, Earth Roo only earth...).
// Kept outside storage so it does not touch what the player has learned.
import { BOMB_TYPES, BombId, ElementId } from '../config';
import { hasBombType } from '../storage';

let arena = false;
let formElement: ElementId | null = null;

export function setArenaLoadout(on: boolean): void {
  arena = on;
}

export function inArenaLoadout(): boolean {
  return arena;
}

/** The active form's element (or null): only its potions work while it lasts. */
export function setFormElement(element: ElementId | null): void {
  formElement = element;
}

/** Is the potion currently blocked by the form (an element that is not the form's)? */
export function isBlockedBomb(type: BombId): boolean {
  return formElement !== null && BOMB_TYPES[type].element !== formElement;
}

/** Does Roo already own the potion (learned, or any in the Arena), regardless of the form? */
export function isOwnedBomb(type: BombId): boolean {
  return arena || hasBombType(type);
}

/** Is the potion available now? (learned or in the Arena, and not blocked by the form) */
export function canUseBomb(type: BombId): boolean {
  if (isBlockedBomb(type)) return false;
  return arena || hasBombType(type);
}
