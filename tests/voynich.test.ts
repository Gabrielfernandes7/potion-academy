import { describe, expect, it } from 'vitest';
import { EVA_COMMON, EVA_LETTERS, SECTIONS, SectionId, folioLabel, voynichLines, voynichWords } from '../src/game/voynich';
import { MANUSCRIPT } from '../src/game/manuscript';
import { ornamentSvg, starBullet } from '../src/ui/ornaments';

const IDS = Object.keys(SECTIONS) as SectionId[];

describe('Voynichese', () => {
  it('is deterministic: the same seed gives the same words', () => {
    expect(voynichWords('quimera', 12)).toEqual(voynichWords('quimera', 12));
    expect(voynichWords('quimera', 12)).not.toEqual(voynichWords('belladona', 12));
  });
  it('only uses the letters of the EVA alphabet, in lowercase', () => {
    for (const seed of ['a', 'roo', 'mandragora', 'x'.repeat(20)]) {
      for (const w of voynichWords(seed, 60)) {
        expect(w.length).toBeGreaterThanOrEqual(2);
        for (const ch of w) expect(EVA_LETTERS.includes(ch), `${w}:${ch}`).toBe(true);
      }
    }
  });
  it('mixes common words from the real manuscript with new words', () => {
    const words = voynichWords('mistura', 200);
    expect(words.some(w => EVA_COMMON.includes(w))).toBe(true);
    expect(words.some(w => !EVA_COMMON.includes(w))).toBe(true);
  });
  it('the lines have the requested number of words', () => {
    const lines = voynichLines('linhas', 3, 4);
    expect(lines).toHaveLength(3);
    for (const l of lines) expect(l.split(' ')).toHaveLength(4);
  });
});

describe('folios and sections', () => {
  it('two sides per leaf: r and v', () => {
    expect([0, 1, 2, 3, 9].map(folioLabel)).toEqual(['f. 1r', 'f. 1v', 'f. 2r', 'f. 2v', 'f. 5v']);
    expect(folioLabel(-4)).toBe('f. 1r');
  });
  it('every page is in a section that exists, and the five sections have an ornament', () => {
    for (const e of MANUSCRIPT) expect(IDS, e.id).toContain(e.section);
    for (const id of IDS) {
      expect(SECTIONS[id].name).not.toBe('');
      const svg = ornamentSvg(id, 80);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('width="80"');
      expect(svg).not.toMatch(/<image|href=|<script|http/i);
    }
    expect(new Set(IDS.map(id => ornamentSvg(id))).size).toBe(IDS.length);
  });
  it('the plants are in the herbal section and the Chimera in the balneological one', () => {
    const sec = (id: string): string => MANUSCRIPT.find(e => e.id === id)!.section;
    expect(['belladona', 'flor', 'mandragora'].map(sec)).toEqual(['herbaria', 'herbaria', 'herbaria']);
    expect(sec('quimera')).toBe('balneologica');
  });
  it('the paragraph star is an SVG', () => {
    expect(starBullet(16)).toContain('width="16"');
  });
});
