import { describe, expect, it } from 'vitest';
import { BLOCK_NAME, BLOCK_TEXTURE, BlockStyle, blockStyleOf, blockTextureOf } from '../src/game/stages/blockStyles';
import { STAGES } from '../src/game/stages/index';

const STYLES = Object.keys(BLOCK_TEXTURE) as BlockStyle[];

describe('blocks per stage', () => {
  it('every campaign stage has a block; the books belong to the Library (three stages), and the parchment repeats in the duel, the scriptorium and the Observatory gallery', () => {
    const styles = STAGES.map(s => blockStyleOf(s));
    expect(styles.filter(s => s === 'books')).toHaveLength(3);
    expect(styles.filter(s => s === 'scroll')).toHaveLength(3);
    expect(STAGES.every(s => s.block !== undefined)).toBe(true);
  });
  it('every style has a texture and a name, and the textures do not repeat', () => {
    for (const s of STYLES) {
      expect(BLOCK_TEXTURE[s], s).toBeTruthy();
      expect(BLOCK_NAME[s], s).toBeTruthy();
    }
    expect(new Set(STYLES.map(s => BLOCK_TEXTURE[s])).size).toBe(STYLES.length);
  });
  it('the first block is the wooden crate and the garden uses the flowerbed', () => {
    expect(blockTextureOf(STAGES[0])).toBe('block');
    expect(blockTextureOf(STAGES[STAGES.length - 1])).toBe('g_block');
  });
  it('without a choice, the stage uses wood (castle) or flowerbed (garden)', () => {
    expect(blockStyleOf({ theme: 'stone' })).toBe('wood');
    expect(blockStyleOf({ theme: 'crypt' })).toBe('wood');
    expect(blockStyleOf({ theme: 'garden' })).toBe('garden');
  });
});
