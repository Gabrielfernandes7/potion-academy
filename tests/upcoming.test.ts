import { describe, expect, it } from 'vitest';
import { CHAPTERS, CHAPTER_LIST, LAST_STAGE, STAGES } from '../src/game/stages/index';
import { SEALED_MESSAGE, UPCOMING_CHAPTERS, isUpcoming } from '../src/game/stages/upcoming';

describe('sealed chapters on the map', () => {
  it('none at the moment: the Library and the Observatory are already campaign chapters', () => {
    expect(UPCOMING_CHAPTERS).toHaveLength(0);
    const ids = CHAPTER_LIST.map(c => c.id);
    expect(ids).toContain('biblioteca');
    expect(ids).toContain('observatorio');
    expect(STAGES.map(s => s.chapter ?? '').join('|')).toMatch(/OBSERVAT/);
  });
  it('the Observatory sits between the Library and the Return, with 4 consecutive stages (13 to 16)', () => {
    const ids = CHAPTER_LIST.map(c => c.id);
    expect(ids.indexOf('observatorio')).toBe(ids.indexOf('biblioteca') + 1);
    expect(ids.indexOf('retorno')).toBe(ids.indexOf('observatorio') + 1);
    expect(CHAPTERS.find(c => c.id === 'observatorio')).toMatchObject({ first: 13, last: 16 });
    expect(LAST_STAGE).toBe(STAGES.length);
  });
  it('any chapter that becomes sealed again needs a notice and to be outside the campaign', () => {
    for (const c of UPCOMING_CHAPTERS) expect(isUpcoming(c.id)).toBe(true);
    expect(isUpcoming('vale')).toBe(false);
    expect(SEALED_MESSAGE).toContain('Selado');
  });
});
