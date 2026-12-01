// Keys for the game actions, which the player can remap (pure rule; only load/save use localStorage).
// The arrows, ENTER (pause), R (restart), 1 to 4 (flasks) and ESC stay fixed.
import { Storage } from '../storage';

export type KeyAction = 'bomb' | 'transform' | 'ability' | 'ability2' | 'defense' | 'detonate';

export interface KeyActionDef { id: KeyAction; label: string; code: number }

// the browser's keyCode (the same one Phaser uses in Phaser.Input.Keyboard.KeyCodes)
export const KEY_ACTIONS: readonly KeyActionDef[] = [
  { id: 'bomb', label: 'Colocar poção', code: 32 },
  { id: 'transform', label: 'Transformar', code: 84 },
  { id: 'ability', label: 'Habilidade da forma', code: 88 },
  { id: 'ability2', label: 'Segunda habilidade', code: 67 },
  { id: 'defense', label: 'Defesa', code: 86 },
  { id: 'detonate', label: 'Detonar poção de Ar', code: 68 },
];

export type KeyMap = Record<KeyAction, number>;

export const DEFAULT_KEYMAP: KeyMap = Object.fromEntries(KEY_ACTIONS.map(a => [a.id, a.code])) as KeyMap;

// setas, Enter, Esc, R, 1 a 4, ? e H (ajuda), Tab e Shift: reservadas
const RESERVED = new Set([37, 38, 39, 40, 13, 27, 82, 49, 50, 51, 52, 72, 9, 16, 17, 18, 91, 93]);

export function isReservedKey(code: number): boolean {
  return RESERVED.has(code);
}

/** Short key name to show on screen. */
export function keyLabel(code: number): string {
  if (code === 32) return 'Espaço';
  if (code >= 65 && code <= 90) return String.fromCharCode(code);
  if (code >= 48 && code <= 57) return String.fromCharCode(code);
  if (code >= 96 && code <= 105) return `Num ${code - 96}`;
  if (code >= 112 && code <= 123) return `F${code - 111}`;
  return `Tecla ${code}`;
}

/**
 * Changes an action's key. A reserved key does not count (returns the same map); if another action already used the key,
 * the two swap places (two actions never share a key).
 */
export function rebind(map: KeyMap, action: KeyAction, code: number): KeyMap {
  if (isReservedKey(code) || !Number.isInteger(code) || code <= 0) return map;
  const next = { ...map };
  const other = KEY_ACTIONS.find(a => a.id !== action && next[a.id] === code);
  if (other) next[other.id] = next[action];
  next[action] = code;
  return next;
}

/** Reads a saved map, ignoring anything invalid or repeated. */
export function sanitizeKeymap(saved: unknown): KeyMap {
  const out = { ...DEFAULT_KEYMAP };
  if (!saved || typeof saved !== 'object') return out;
  const used = new Set<number>();
  for (const a of KEY_ACTIONS) {
    const v = (saved as Record<string, unknown>)[a.id];
    if (typeof v === 'number' && Number.isInteger(v) && v > 0 && !isReservedKey(v) && !used.has(v)) out[a.id] = v;
  }
  // if the save left two actions on the same key, everything goes back to the default
  const codes = Object.values(out);
  return new Set(codes).size === codes.length ? out : { ...DEFAULT_KEYMAP };
}

const KEY = 'bombroo_keymap';
let current: KeyMap | null = null;

export function getKeymap(): KeyMap {
  if (!current) current = sanitizeKeymap(Storage.get<unknown>(KEY, null));
  return current;
}

export function setKeymap(map: KeyMap): void {
  current = map;
  Storage.set(KEY, map);
}

export function resetKeymap(): KeyMap {
  setKeymap({ ...DEFAULT_KEYMAP });
  return getKeymap();
}
