// HTML contract: the code looks up elements by id; if the id disappears or is mistyped, the screen breaks silently.
// This test reads the source code and checks each cited id against index.html (and the support pages against theirs).
import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import manuscritoHtml from '../../manuscript.html?raw';
import spritesHtml from '../../sprites.html?raw';
import livroHtml from '../../book.html?raw';
import manuscritoTs from '../../src/pages/manuscript.ts?raw';
import livroTs from '../../src/pages/book.ts?raw';
import spritesTs from '../../src/pages/sprites.ts?raw';
import { SPRITE_GROUPS, groupOf } from '../../src/textures/groups';
import { MANUSCRIPT } from '../../src/game/manuscript';

const ids = (html: string): Set<string> => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));

// the game UI source code, as text (import.meta.glob is Vite's: no Node dependency)
const gameUi = import.meta.glob<string>(['/src/ui/**/*.ts', '/src/scenes/**/*.ts', '/src/main.ts', '/src/game/launcher.ts'], { query: '?raw', import: 'default', eager: true });
const rootHtml = import.meta.glob<string>('/*.html', { query: '?raw', import: 'default', eager: true });
const allTs = Object.keys(import.meta.glob('/src/**/*.ts'));

describe('HTML contract', () => {
  const index = ids(indexHtml);

  it('every id used in byId/setShown/isShown in the game UI exists in index.html', () => {
    const missing: string[] = [];
    for (const [file, src] of Object.entries(gameUi)) {
      for (const m of src.matchAll(/(?:byId|setShown|isShown)\(\s*'([a-z][\w-]*)'/g)) {
        if (!index.has(m[1])) missing.push(`${file}: ${m[1]}`);
      }
    }
    expect(missing, 'ids que o código procura e o index.html não tem').toEqual([]);
    expect(Object.keys(gameUi).length, 'o glob achou os arquivos').toBeGreaterThan(8);
  });

  it('the support pages find their ids', () => {
    const pages: Array<[string, string, string]> = [['manuscript.html', manuscritoHtml, manuscritoTs], ['sprites.html', spritesHtml, spritesTs], ['book.html', livroHtml, livroTs]];
    for (const [name, html, ts] of pages) {
      const have = ids(html);
      for (const m of ts.matchAll(/getElementById\(\s*'([\w-]+)'/g)) {
        expect(have.has(m[1]), `${name} precisa de #${m[1]}`).toBe(true);
      }
    }
  });

  it('each .html page at the root points to a script that exists', () => {
    // the error pages (404, 500) are static, without the game: they are not included here
    const entries = Object.entries(rootHtml).filter(([f]) => !/\/(404|500)\.html$/.test(f));
    expect(entries.length).toBeGreaterThanOrEqual(5);
    for (const [file, html] of entries) {
      const m = html.match(/<script type="module" src="([^"]+)"/);
      expect(m, `${file} precisa de um <script type="module">`).not.toBeNull();
      expect(allTs, `${file} aponta para ${m![1]}`).toContain(m![1]);
    }
  });
});

describe('sprite contract', () => {
  it('every texture cited in the Manuscript falls into a known catalog group (not "Outros")', () => {
    for (const e of MANUSCRIPT) {
      for (const k of e.sprite.frames) expect(groupOf(k).id, `${e.id}: a textura ${k} caiu em "Outros": nome errado?`).not.toBe('other');
    }
  });
  it('the catalog groups have unique ids and the last one is "Outros"', () => {
    expect(new Set(SPRITE_GROUPS.map(g => g.id)).size).toBe(SPRITE_GROUPS.length);
    expect(SPRITE_GROUPS[SPRITE_GROUPS.length - 1].id).toBe('other');
  });
});
