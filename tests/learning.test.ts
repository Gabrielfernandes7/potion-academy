import { describe, expect, it } from 'vitest';
import { BOMB_ORDER } from '../src/config';
import { BOMB_TYPES } from '../src/config';
import { FORMS } from '../src/game/forms';
import { FORM_LESSONS, LEARNED_AFTER_STAGE, LESSON_FORMS, formLearned, learnedAfter, lessonReached, lessonsAtStart, lessonsForHit } from '../src/game/learning';
import { STAGES } from '../src/game/stages/index';

describe('potions learned on the journey', () => {
  it('fire is the first element: the starting one does not need to be learned', () => {
    expect(BOMB_ORDER[0]).toBe('normal');
    expect(Object.values(LEARNED_AFTER_STAGE)).not.toContain('normal');
  });

  it('each element potion is learned only once, on a stage that exists', () => {
    const learned = Object.values(LEARNED_AFTER_STAGE);
    expect(new Set(learned).size).toBe(learned.length);
    expect(new Set(learned)).toEqual(new Set(['mega', 'pierce', 'remote']));
    for (const s of Object.keys(LEARNED_AFTER_STAGE)) expect(STAGES.length).toBeGreaterThanOrEqual(Number(s));
  });

  it('water comes before the Tower fire, earth before the Well and air after the Well', () => {
    expect(learnedAfter(1)).toBe('mega');
    expect(learnedAfter(3)).toBe('pierce');
    expect(learnedAfter(4)).toBe('remote');
    expect(learnedAfter(2)).toBeUndefined();
  });
});

describe('transformations: lessons on the journey', () => {
  const none = (): boolean => false;
  const only = (...ids: string[]) => (f: string): boolean => ids.includes(f);

  it('fire is unlocked from the start; in the Arena, everything', () => {
    expect(formLearned('fire', none, false)).toBe(true);
    for (const f of ['water', 'earth', 'air'] as const) {
      expect(formLearned(f, none, false)).toBe(false);
      expect(formLearned(f, none, true)).toBe(true);
    }
  });

  it('the other forms only work after the lesson', () => {
    expect(formLearned('water', only('water') as never, false)).toBe(true);
    expect(formLearned('earth', only('water') as never, false)).toBe(false);
  });

  it('each form comes in the stage after its potion (or before the boss), never together with the potion', () => {
    for (const f of LESSON_FORMS) {
      const lesson = FORM_LESSONS[f];
      const potionStage = Number(Object.entries(LEARNED_AFTER_STAGE).find(([, p]) => p === lesson.potion)![0]);
      expect(lesson.stage, f).toBeGreaterThan(potionStage);
      expect(lesson.stage, f).toBeLessThanOrEqual(STAGES.length);
      expect(BOMB_TYPES[lesson.potion].element).toBe(FORMS[f].element);
    }
  });

  it('water in the middle of stage 2, earth on entering stage 4 (before the Chimera) and air in the middle of stage 5', () => {
    expect(FORM_LESSONS.water).toMatchObject({ stage: 2, trigger: 'hits' });
    expect(FORM_LESSONS.earth).toMatchObject({ stage: 4, trigger: 'start' });
    expect(FORM_LESSONS.air).toMatchObject({ stage: 5, trigger: 'hits' });
    expect(STAGES[3].boss).toBe('chimera');
    expect(STAGES[1].boss).toBeUndefined();
    expect(STAGES[4].boss).toBeUndefined();
  });

  it('only the "on start" lessons come for free, on the right stage', () => {
    expect(lessonsAtStart(4)).toEqual(['earth']);
    expect(lessonsAtStart(2)).toEqual([]);
    expect(lessonsAtStart(5)).toEqual([]);
  });

  it('a hit of the element teaches the stage form, and only after enough hits', () => {
    expect(lessonsForHit(2, 'water')).toEqual(['water']);
    expect(lessonsForHit(2, 'fire')).toEqual([]);
    expect(lessonsForHit(3, 'water')).toEqual([]);
    expect(lessonsForHit(5, 'air')).toEqual(['air']);
    expect(lessonReached('water', 2)).toBe(false);
    expect(lessonReached('water', 3)).toBe(true);
  });
});
