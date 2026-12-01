import { describe, expect, it } from 'vitest';
import { clampVolume } from '../src/audio/prefs';
import { audio } from '../src/audio/AudioEngine';
import { FakeContext } from './helpers/fakeAudio';

describe('volume', () => {
  it('stays between 0 and 1; an odd value becomes the default', () => {
    expect(clampVolume(0.4)).toBe(0.4);
    expect(clampVolume(7)).toBe(1);
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume('alto')).toBe(1);
    expect(clampVolume(NaN, 0.5)).toBe(0.5);
  });
  it('the engine accepts volume changes with and without a context', () => {
    expect(() => audio.setSfxVolume(0.3)).not.toThrow();
    audio.attachContext(new FakeContext() as unknown as AudioContext);
    expect(() => { audio.setSfxVolume(0); audio.setMusicVolume(0.5); }).not.toThrow();
  });
});
