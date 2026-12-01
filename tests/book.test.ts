import { describe, expect, it } from 'vitest';
import { TRACKS } from '../src/audio/tracks';
import { BOOK, pageIndexOf, words } from '../src/game/book';
import { SECTIONS } from '../src/game/voynich';
import { H, W, disc, type Ctx } from '../src/pages/bookDraw';
import { BOOK_SCENES, SCENE_SPRITES } from '../src/pages/bookScenes';

describe('the Book of Roo: the text', () => {
  it('there are 13 spreads, with unique ids, folios and titles, and the cover comes first', () => {
    expect(BOOK).toHaveLength(13);
    expect(BOOK[0].id).toBe('capa');
    expect(BOOK[BOOK.length - 1].id).toBe('frasco');
    for (const campo of ['id', 'folio', 'title'] as const) expect(new Set(BOOK.map(p => p[campo])).size, campo).toBe(BOOK.length);
    expect(BOOK.map(p => p.folio)).toEqual(['f. 1r', 'f. 1v', 'f. 2r', 'f. 2v', 'f. 3r', 'f. 3v', 'f. 4r', 'f. 4v', 'f. 5r', 'f. 5v', 'f. 6r', 'f. 6v', 'f. 7r']);
  });
  it('each spread has three paragraphs, of a size that fits the page, and a copyist gloss', () => {
    for (const p of BOOK) {
      expect(p.text, p.id).toHaveLength(3);
      expect(words(p), p.id).toBeGreaterThan(60);
      expect(words(p), p.id).toBeLessThan(260);
      expect(p.gloss.text.length, p.id).toBeGreaterThan(30);
      for (const campo of [p.rubric, p.title, p.caption]) expect(campo.trim(), p.id).not.toBe('');
    }
  });
  it('the story has what was asked for: the iridescent bubble, the candles, the broken bread and Belladonna\'s philosophy', () => {
    const all = (id: string): string => BOOK.find(p => p.id === id)!.text.join(' ').toLowerCase();
    expect(all('bolha')).toContain('iridescente');
    expect(BOOK.find(p => p.id === 'bolha')!.caption.toLowerCase()).toContain('velas');
    expect(all('bolha')).toContain('velas');
    expect(all('paes')).toContain('cinco pães');
    expect(all('paes')).toContain('partido');
    expect(all('belladona')).toContain('de um sopro e de sabão nasce pão');
  });
  it('does NOT quote verses: no reference (book and number) nor a quotation of a sacred text in quotes', () => {
    const all = BOOK.map(p => `${p.title} ${p.rubric} ${p.text.join(' ')} ${p.gloss.text} ${p.caption}`).join(' ');
    expect(all).not.toMatch(/\b(Mt|Mc|Lc|Jo|At|Sl|Is|Ecl|Pr|Rm|Gn|Ex)\s?\d+[,.:]\d+/);
    expect(all).not.toMatch(/\b(Mateus|Marcos|Lucas|João|Atos|Salmos?|Isaías|Eclesiastes)\s+\d+/);
  });
  it('the message runs through the book: dedicating one\'s life to Jesus and serving the poorest, the widows and the orphans', () => {
    const glosses = BOOK.map(p => p.gloss.text.toLowerCase()).join(' ');
    expect(glosses).toContain('jesus');
    expect(glosses).toContain('viúva');
    expect(glosses).toContain('órfã');
    expect(glosses).toContain('pobres');
    expect(BOOK.filter(p => /viúva|órfã|pobre/.test(`${p.text.join(' ')} ${p.gloss.text}`.toLowerCase())).length).toBeGreaterThanOrEqual(8);
  });
  it('Christianity comes in with reverence: no text mentions a cross', () => {
    for (const p of BOOK) expect(`${p.title} ${p.text.join(' ')} ${p.gloss.text} ${p.caption}`.toLowerCase(), p.id).not.toMatch(/\bcruz\b/);
  });
  it('each spread uses a codex section and a music track that exist', () => {
    const faixas = new Set(TRACKS.map(t => t.id));
    for (const p of BOOK) {
      expect(Object.keys(SECTIONS), p.id).toContain(p.section);
      expect(faixas.has(p.track), `${p.id}: faixa ${p.track}`).toBe(true);
    }
  });
  it('the #id address leads to the right spread (and an unknown id falls back to the cover)', () => {
    expect(pageIndexOf('bolha')).toBe(3);
    expect(pageIndexOf('frasco')).toBe(12);
    expect(pageIndexOf('primavera')).toBe(11);
    expect(pageIndexOf('nada')).toBe(0);
    expect(pageIndexOf('')).toBe(0);
  });
});

// A fake 2D context: accepts any call and property. Used to run each scene and catch typos
// and math errors (NaN in the coordinates), without a browser.
function fakeContext(registry: number[][]): Ctx {
  const target: Record<string, unknown> = {};
  return new Proxy(target, {
    get: (_t, name: string) => {
      if (name in target) return target[name];
      return (...args: unknown[]): void => { registry.push(args.filter((a): a is number => typeof a === 'number')); };
    },
    set: (_t, name: string, v) => { target[name] = v; return true; },
  }) as unknown as Ctx;
}

describe('the Book of Roo: the engravings', () => {
  it('every spread has a scene', () => {
    for (const p of BOOK) expect(typeof BOOK_SCENES[p.scene], p.id).toBe('function');
    expect(Object.keys(BOOK_SCENES).sort()).toEqual([...new Set(BOOK.map(p => p.scene))].sort());
  });
  it('each scene runs at several instants, without errors and without NaN in the coordinates', () => {
    for (const p of BOOK) {
      for (const t of [0, 0.4, 3.7, 11.2, 41]) {
        const reg: number[][] = [];
        expect(() => BOOK_SCENES[p.scene](fakeContext(reg), t, {}), `${p.id} em t=${t}`).not.toThrow();
        expect(reg.length, p.id).toBeGreaterThan(20); // actually drew something
        // a single assertion per scene: one expect per number (262 thousand calls) cost ~2 s and not the game
        const ruins = reg.filter(args => args.some(n => !Number.isFinite(n))).map(args => args.join(','));
        expect(ruins, `${p.id} t=${t}`).toEqual([]);
      }
    }
  });
  it('the textures the scenes ask for include baby Roo in the bubble (16 frames) and the characters', () => {
    for (let i = 0; i < 16; i++) expect(SCENE_SPRITES).toContain(`roo_bubble_fetal_${i}`);
    for (const k of ['witch_idle_0', 'anselmo_front_0', 'mestre_sombra_0', 'roo_down_0', 'hud_flask_empty']) expect(SCENE_SPRITES).toContain(k);
  });
  it('the scene canvas is 4:3 and tiny discs come out square (never a "+", which would look like a cross)', () => {
    expect(W / H).toBeCloseTo(4 / 3);
    const squares: number[][] = [];
    disc(fakeContext(squares), 10, 10, 2, '#fff');
    expect(squares).toHaveLength(1); // a single rectangle
    const large: number[][] = [];
    disc(fakeContext(large), 10, 10, 6, '#fff');
    expect(large.length).toBeGreaterThan(5); // rows of a real disc
  });
});
