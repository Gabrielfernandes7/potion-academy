import { describe, expect, it } from 'vitest';
import { STAGE_SCHEMA, migrateCompleted } from '../../src/game/stages/migration';

describe('stage progress migration', () => {
  it('the Fog came in as stage 3: stages from 3 on move up one number', () => {
    expect(migrateCompleted([1, 2, 3, 4, 7, 10], 1).slice(0, 2)).toEqual([1, 2]);
    expect(migrateCompleted([1, 2, 3], 1)).toEqual([1, 2, 5]); // 3 -> 4 (Fog) -> 5 (Well)
  });
  it('the Well came in as stage 4: from version 2 to 3, stages from 4 on move up one number', () => {
    expect(migrateCompleted([1, 2, 3, 4, 7, 10], 2)).toEqual([1, 2, 3, 5, 8, 19]);
  });
  it('the Library came in between the Tower and the Return: from version 3 to 4, stages from 9 on move up four', () => {
    expect(migrateCompleted([8, 9, 12], 3)).toEqual([8, 17, 20]); // and then the Observatory pushes the Return again
  });
  it('the Observatory came in between the Library and the Return: from version 4 to 5, stages from 13 on move up four', () => {
    expect(migrateCompleted([8, 12, 13, 16], 4)).toEqual([8, 12, 17, 20]);
  });
  it('end to end, from version 1 to the current one', () => {
    expect(migrateCompleted([1, 2, 3, 4, 7, 10], 1)).toEqual([1, 2, 5, 6, 17, 20]);
  });
  it('without a saved version, version 1 applies; at the current version nothing changes', () => {
    expect(migrateCompleted([1, 2], 1)).toEqual([1, 2]);
    expect(migrateCompleted([1, 2, 5], STAGE_SCHEMA)).toEqual([1, 2, 5]);
  });
  it('lista vazia e repetidos', () => {
    expect(migrateCompleted([], 1)).toEqual([]);
    expect(migrateCompleted([4, 4, 3], 1)).toEqual([5, 6]);
  });
});
