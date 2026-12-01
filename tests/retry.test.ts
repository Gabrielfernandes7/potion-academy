import { describe, expect, it } from 'vitest';
import { retryData } from '../src/game/retry';

describe('restart on losing', () => {
  it('the campaign goes back to the stage where Roo lost, not to stage 1 nor to the start of the chapter', () => {
    expect(retryData(1, null, 0)).toEqual({ stage: 1 });
    expect(retryData(3, null, 0)).toEqual({ stage: 3 });
    expect(retryData(7, null, 0)).toEqual({ stage: 7 });
  });

  it('in the Arena, restarts the fight against the same boss', () => {
    expect(retryData(0, 'belladonna', 0)).toEqual({ stage: 0, arena: 'belladonna' });
  });
});
