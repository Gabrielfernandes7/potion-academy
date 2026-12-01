import { describe, expect, it } from 'vitest';
import { doorOpensByGem } from '../src/game/pickupRules';
import { CONFIG } from '../src/config';

describe('porta e gemas', () => {
  it('on a braziers stage, picking up the gems does not open the door', () => {
    expect(doorOpensByGem({ type: 'braziers', count: 3 }, CONFIG.gemsForDoor, false, false)).toBe(false);
  });
  it('on a gems stage, the door opens with the required gems', () => {
    expect(doorOpensByGem({ type: 'gems' }, CONFIG.gemsForDoor, false, false)).toBe(true);
    expect(doorOpensByGem({ type: 'gems' }, CONFIG.gemsForDoor - 1, false, false)).toBe(false);
  });
  it('on a boss stage, the door does not open by gems; and does not reopen if it is already open', () => {
    expect(doorOpensByGem({ type: 'gems' }, CONFIG.gemsForDoor, true, false)).toBe(false);
    expect(doorOpensByGem({ type: 'gems' }, CONFIG.gemsForDoor, false, true)).toBe(false);
  });
});
