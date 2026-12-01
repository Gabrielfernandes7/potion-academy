import { describe, expect, it } from 'vitest';
import { ELEMENTS, ElementId } from '../src/config';
import { LATIN, ROUGH_FILTER, elementIconSvg } from '../src/ui/elementIcons';

const ALL = Object.keys(ELEMENTS) as ElementId[];

describe('attribute icons', () => {
  it('there is one SVG for each alchemy attribute, all different', () => {
    const svgs = ALL.map(e => elementIconSvg(e));
    expect(new Set(svgs).size).toBe(ALL.length);
    for (const s of svgs) {
      expect(s.startsWith('<svg')).toBe(true);
      expect(s.endsWith('</svg>')).toBe(true);
      expect(s).toContain('viewBox="0 0 48 48"');
      expect(s).toContain('aria-hidden="true"');
    }
  });
  it('the size is the requested one and the class names the element', () => {
    const s = elementIconSvg('water', 40);
    expect(s).toContain('width="40"');
    expect(s).toContain('height="40"');
    expect(s).toContain('el-water');
  });
  it('only ink and watercolor: no external image or script', () => {
    for (const e of ALL) {
      const s = elementIconSvg(e);
      expect(s).not.toMatch(/<image|href=|<script|http/i);
    }
  });
  it('the ink filter exists and has the id the icons use', () => {
    expect(ROUGH_FILTER).toContain('id="rough"');
    expect(elementIconSvg('fire')).toContain('url(#rough)');
  });
  it('each attribute has the manuscript Latin name', () => {
    expect(LATIN).toEqual({ fire: 'sulphur', water: 'mercurius', earth: 'sal', air: 'aer' });
  });
});
