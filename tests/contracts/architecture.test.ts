// Layer rule (docs/25-arquitetura-para-agentes.md). The game logic (src/game) does not import Phaser or
// scenes/screens at runtime, except in the "wiring" files listed below. Type imports do not count.
// The lists are the baseline of what already exists: a new file that breaks the rule fails here; when an exception
// is no longer needed, this test also fails, so the list only shrinks.
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>('/src/**/*.ts', { query: '?raw', import: 'default', eager: true });
const isGame = (f: string) => f.startsWith('/src/game/') && !f.endsWith('.test.ts');

// value imports (not `import type`), with the module path
function valueImports(src: string): string[] {
  const out: string[] = [];
  const re = /^import\s+(?!type\s)[^;]*?from\s+['"]([^'"]+)['"]|^import\s+['"]([^'"]+)['"]/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) out.push(m[1] ?? m[2]);
  return out;
}

// relative path -> absolute path inside src/
function resolve(from: string, spec: string): string | null {
  if (spec === 'phaser') return 'phaser';
  if (!spec.startsWith('.')) return null;
  const parts = from.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '.' || seg === '') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return parts.join('/');
}

// Files that wire the logic to Phaser (they draw, animate, react to events). They may import Phaser.
const PHASER_ADAPTERS = new Set([
  '/src/game/BombSystem.ts',
  '/src/game/effects/Fog.ts',
  '/src/game/entities/bosses/belladonna/BelladonnaController.ts',
  '/src/game/entities/bosses/BossBase.ts',
  '/src/game/entities/enemies/EnemySystem.ts',
  '/src/game/entities/hitEffects.ts',
  '/src/game/fx/objectPool.ts',
  '/src/game/fx/particlePool.ts',
  '/src/game/launcher.ts',
  '/src/game/PickupSystem.ts',
  '/src/game/RooFormSystem.ts',
  '/src/game/types.ts', // imports Phaser types as values: a candidate for `import type`
]);

// Scene/screen dependencies the logic already has. They do not grow: when removing one, take it off the list.
const SCENE_UI_BASELINE = new Set([
  '/src/game/entities/bosses/BossBase.ts', // ui/theme (cores)
  '/src/game/launcher.ts', // scenes and DOM screens: the navigation bridge
  '/src/game/PlayerController.ts', // ui/haptics
  '/src/game/RooFormSystem.ts', // ui/abilityButton
  '/src/game/StoryDirector.ts', // ui/dialogue e ui/stageIntro
]);

function offenders(pred: (imports: string[]) => boolean): string[] {
  return Object.keys(sources).filter(f => isGame(f) && pred(valueImports(sources[f]).map(s => resolve(f, s) ?? '')));
}

describe('architecture: layers of src/game', () => {
  it('only the wiring files import Phaser', () => {
    const bad = offenders(imps => imps.includes('phaser'));
    const novos = bad.filter(f => !PHASER_ADAPTERS.has(f));
    expect(novos, 'lógica pura não importa Phaser: mova a regra para arquivo puro ou registre a ligação').toEqual([]);
  });

  it('the wiring list has no stale entries', () => {
    const bad = new Set(offenders(imps => imps.includes('phaser')));
    const leftover = [...PHASER_ADAPTERS].filter(f => !bad.has(f));
    expect(leftover).toEqual([]);
  });

  it('src/game does not import scenes or screens (ui/) beyond the baseline', () => {
    const bad = offenders(imps => imps.some(p => /\/src\/(scenes|ui)\//.test(p) || /^\/src\/(scenes|ui)\//.test(p)));
    const novos = bad.filter(f => !SCENE_UI_BASELINE.has(f));
    expect(novos, 'nova dependência de cena/tela em src/game: use um evento, um registro ou injeção').toEqual([]);
  });

  it('the scene/screen baseline has no stale entries', () => {
    const bad = new Set(offenders(imps => imps.some(p => /^\/src\/(scenes|ui)\//.test(p))));
    expect([...SCENE_UI_BASELINE].filter(f => !bad.has(f))).toEqual([]);
  });
});
