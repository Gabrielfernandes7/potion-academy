// What Roo learns along the journey (pure). Nothing is bought: potions come on completing a stage and
// transformations come as a lesson, in the next stage, after Roo has used the potion. Fire is the first
// element and the master's first lesson: from the start.
import { BOMB_TYPES, type BombId, type ElementId } from '../config';
import type { FormId } from './forms/types';

// Stage completed -> potion learned. The numbers are those of the current numbering (stages/index.ts).
export const LEARNED_AFTER_STAGE: Readonly<Record<number, BombId>> = {
  1: 'mega', // The Calling: the laboratory's water (Water Potion)
  3: 'pierce', // The Fog: the salt that binds (Earth Potion)
  4: 'remote', // The Well: the breath the Chimera leaves behind (Air Potion)
};

export function learnedAfter(stage: number): BombId | undefined {
  return LEARNED_AFTER_STAGE[stage];
}

export type LessonForm = Exclude<FormId, 'fire'>;

// Each form's lesson: which stage it comes in and what triggers it.
//   'hits'  : mid-stage, after `hits` hits of the element's potion on enemies (if Roo wins the stage
//             without getting there, it is learned anyway: the lesson is never lost);
//   'start' : when the stage starts (Earth comes before the boss it binds, the Chimera).
export interface FormLesson {
  stage: number;
  trigger: 'hits' | 'start';
  hits: number;
  potion: BombId; // the potion of the form's element (already learned before the lesson stage)
}

export const FORM_LESSONS: Readonly<Record<LessonForm, FormLesson>> = {
  water: { stage: 2, trigger: 'hits', hits: 3, potion: 'mega' }, // Hall of Echoes, after the Water Potion
  earth: { stage: 4, trigger: 'start', hits: 0, potion: 'pierce' }, // The Well: before the Chimera
  air: { stage: 5, trigger: 'hits', hits: 3, potion: 'remote' }, // Tower Staircase, after the Air Potion
};

export const LESSON_FORMS = Object.keys(FORM_LESSONS) as LessonForm[];

/** The forms learned when the stage starts. */
export function lessonsAtStart(stage: number): LessonForm[] {
  return LESSON_FORMS.filter(f => FORM_LESSONS[f].stage === stage && FORM_LESSONS[f].trigger === 'start');
}

/** The forms that a hit of the element teaches in this stage (those learned by hits that use that element). */
export function lessonsForHit(stage: number, element: ElementId): LessonForm[] {
  return LESSON_FORMS.filter(f => {
    const l = FORM_LESSONS[f];
    return l.stage === stage && l.trigger === 'hits' && BOMB_TYPES[l.potion].element === element;
  });
}

/** Does the lesson already have enough hits? */
export function lessonReached(form: LessonForm, hitCount: number): boolean {
  return hitCount >= FORM_LESSONS[form].hits;
}

/** Is the form unlocked? Fire, always; the others, after the lesson (`knows`); in the Arena, everything. */
export function formLearned(form: FormId, knows: (f: FormId) => boolean, arena: boolean): boolean {
  if (arena || form === 'fire') return true;
  return knows(form);
}
