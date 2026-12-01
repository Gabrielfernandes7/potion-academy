import { beforeEach, describe, expect, it, vi } from 'vitest';

// fake localStorage: the storage.ts module reads/writes on load, so
// we need to prepare the storage before importing.
function installLocalStorage(initial: Record<string, string> = {}): void {
  const data = new Map<string, string>(Object.entries(initial));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  });
}

describe('storage (persistence keys)', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts with only the fire potion', async () => {
    installLocalStorage();
    const s = await import('../src/storage');
    expect(s.hasBombType('normal')).toBe(true);
    expect(s.hasBombType('mega')).toBe(false);
  });

  it('learning a potion makes it Roo own, without duplicates', async () => {
    installLocalStorage();
    const s = await import('../src/storage');
    s.grantBombType('mega');
    expect(s.hasBombType('mega')).toBe(true);
    s.grantBombType('mega'); // again does not duplicate
    expect(JSON.parse(localStorage.getItem('bombroo_owned')!).filter((x: string) => x === 'mega')).toHaveLength(1);
  });

  it('completing the stage where the potion is learned grants it (learning.ts)', async () => {
    installLocalStorage();
    const s = await import('../src/storage');
    expect(s.hasBombType('mega')).toBe(false);
    s.markStageCompleted(1);
    expect(s.hasBombType('mega')).toBe(true);
  });

  it('reads the saved progress with the original keys', async () => {
    installLocalStorage({ bombroo_owned: '["normal","remote"]' });
    const s = await import('../src/storage');
    expect(s.hasBombType('remote')).toBe(true);
  });
});

describe('storage: stage progress migration', () => {
  beforeEach(() => { vi.resetModules(); });

  it('renumbers the old progress once and writes the version', async () => {
    installLocalStorage({ bombroo_stages_completed: JSON.stringify([1, 2, 3]) });
    const s = await import('../src/storage');
    expect(s.isStageCompleted(1)).toBe(true);
    expect(s.isStageCompleted(3)).toBe(false); // the Fog (new) has not been won yet
    expect(s.isStageCompleted(4)).toBe(false); // nor the Well (Valley boss)
    expect(s.isStageCompleted(5)).toBe(true);  // the old 3 (Staircase) is now 5
    expect(JSON.parse(localStorage.getItem('bombroo_stages_schema')!)).toBe(5);
  });

  it('at the current version it does not renumber again', async () => {
    installLocalStorage({ bombroo_stages_completed: JSON.stringify([1, 2, 3]), bombroo_stages_schema: '5' });
    const s = await import('../src/storage');
    expect(s.isStageCompleted(3)).toBe(true);
    expect(s.isStageCompleted(4)).toBe(false);
  });
});

describe('storage: Arena wins', () => {
  beforeEach(() => { vi.resetModules(); });

  it('starts without wins, stores each boss once and reads it back', async () => {
    installLocalStorage();
    const s = await import('../src/storage');
    expect(s.arenaWins()).toEqual([]);
    s.markArenaWin('lion');
    s.markArenaWin('lion');
    s.markArenaWin('chimera');
    expect(s.arenaWins()).toEqual(['lion', 'chimera']);
    expect(JSON.parse(localStorage.getItem('bombroo_arena_wins')!)).toEqual(['lion', 'chimera']);
  });
  it('an odd saved value does not break reading, and the old progress does not change', async () => {
    installLocalStorage({ bombroo_arena_wins: '"lixo"' });
    const s = await import('../src/storage');
    expect(s.arenaWins()).toEqual([]);
  });
});

describe('storage (invalid data)', () => {
  beforeEach(() => { vi.resetModules(); });

  it('discards unknown potions, wrong types and duplicates', async () => {
    installLocalStorage({ bombroo_owned: JSON.stringify(['mega', 'mega', 'xyz', 7, null]) });
    const s = await import('../src/storage');
    expect(s.hasBombType('normal')).toBe(true);
    expect(s.hasBombType('mega')).toBe(true);
    expect(s.hasBombType('xyz' as never)).toBe(false);
  });

  it('broken JSON or the wrong type does not crash the game', async () => {
    installLocalStorage({ bombroo_owned: '{nao e json', bombroo_stages_completed: '"oi"', bombroo_forms: '42', bombroo_arena_wins: '{"a":1}' });
    const s = await import('../src/storage');
    expect(s.hasBombType('normal')).toBe(true);
    expect(s.isStageCompleted(1)).toBe(false);
    expect(s.arenaWins()).toEqual([]);
    expect(s.knowsForm('fire')).toBe(true);
  });

  it('saved stages: only positive integers, without repeats', async () => {
    const { cleanStageList, cleanStrings } = await import('../src/storage');
    expect(cleanStageList([1, 1, 2.5, -3, '4', 5, 99999])).toEqual([1, 5]);
    expect(cleanStrings(['a', 'b', 'a', 3], ['a'])).toEqual(['a']);
  });
});

describe('storage: save version and side-effect-free import', () => {
  beforeEach(() => { vi.resetModules(); });

  it('importing the module reads and writes nothing', async () => {
    installLocalStorage();
    await import('../src/storage');
    expect(localStorage.getItem('bombroo_save_version')).toBeNull();
    expect(localStorage.getItem('bombroo_stages_schema')).toBeNull();
  });

  it('the first use stamps the save version', async () => {
    installLocalStorage();
    const s = await import('../src/storage');
    s.hasBombType('normal');
    expect(JSON.parse(localStorage.getItem('bombroo_save_version')!)).toBe(s.SAVE_VERSION);
  });

  it('a save from a newer version is not downgraded', async () => {
    installLocalStorage({ bombroo_save_version: '99', bombroo_owned: '["normal","mega"]' });
    const s = await import('../src/storage');
    expect(s.hasBombType('mega')).toBe(true);
    expect(JSON.parse(localStorage.getItem('bombroo_save_version')!)).toBe(99);
  });

  it('resetSaveCache makes it read localStorage again', async () => {
    installLocalStorage();
    const s = await import('../src/storage');
    expect(s.hasBombType('mega')).toBe(false);
    localStorage.setItem('bombroo_owned', '["normal","mega"]');
    s.resetSaveCache();
    expect(s.hasBombType('mega')).toBe(true);
  });
});
