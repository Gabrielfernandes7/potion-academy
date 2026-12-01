import { describe, expect, it } from 'vitest';
import { DEFAULT_KEYMAP, KEY_ACTIONS, keyLabel, rebind, sanitizeKeymap } from '../src/input/keymap';

describe('teclas', () => {
  it('remapping an action changes only its key', () => {
    const m = rebind(DEFAULT_KEYMAP, 'ability', 81); // Q
    expect(m.ability).toBe(81);
    expect(m.bomb).toBe(DEFAULT_KEYMAP.bomb);
  });
  it('another action key: the two swap places', () => {
    const m = rebind(DEFAULT_KEYMAP, 'ability', DEFAULT_KEYMAP.defense);
    expect(m.ability).toBe(DEFAULT_KEYMAP.defense);
    expect(m.defense).toBe(DEFAULT_KEYMAP.ability);
  });
  it('reserved keys (arrows, Enter, R, 1 to 4) are not allowed', () => {
    for (const code of [37, 38, 13, 82, 49, 27]) expect(rebind(DEFAULT_KEYMAP, 'bomb', code)).toBe(DEFAULT_KEYMAP);
  });
  it('two actions never share the same key', () => {
    let m = DEFAULT_KEYMAP;
    for (const a of KEY_ACTIONS) m = rebind(m, a.id, 65 + (a.id.length % 5));
    const codes = Object.values(m);
    expect(new Set(codes).size).toBe(codes.length);
  });
  it('an invalid or repeated save goes back to the default', () => {
    expect(sanitizeKeymap(null)).toEqual(DEFAULT_KEYMAP);
    expect(sanitizeKeymap({ bomb: 'x', ability: -3 })).toEqual(DEFAULT_KEYMAP);
    expect(sanitizeKeymap({ bomb: 65, ability: 65 })).toEqual(DEFAULT_KEYMAP);
    expect(sanitizeKeymap({ bomb: 65 }).bomb).toBe(65);
  });
  it('key names', () => {
    expect(keyLabel(32)).toBe('Espaço');
    expect(keyLabel(88)).toBe('X');
  });
});
