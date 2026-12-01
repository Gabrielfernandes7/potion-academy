import { describe, expect, it } from 'vitest';
import { pluckSamples } from '../src/audio/instruments';
import { mulberry32 } from '../src/audio/tracks';

const SR = 44100;

// fundamental frequency by autocorrelation: the lag at which the signal most resembles itself
// (zero crossings overestimate the pitch in sounds with many harmonics, like the plucked string)
function fundamentalHz(samples: Float32Array, minHz: number, maxHz: number): number {
  let bestLag = 0;
  let bestScore = -Infinity;
  for (let lag = Math.floor(SR / maxHz); lag <= Math.ceil(SR / minHz); lag++) {
    let score = 0;
    for (let i = 0; i + lag < samples.length; i++) score += samples[i] * samples[i + lag];
    if (score > bestScore) { bestScore = score; bestLag = lag; }
  }
  return SR / bestLag;
}

const rms = (xs: Float32Array): number => Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / xs.length);

describe('pluckSamples (Karplus-Strong)', () => {
  it('generates the requested number of samples, with values between -1 and 1', () => {
    const out = pluckSamples(330, SR, 0.5, { rng: mulberry32(7) });
    expect(out.length).toBe(Math.round(SR * 0.5));
    for (const x of out) {
      expect(x).toBeGreaterThanOrEqual(-1);
      expect(x).toBeLessThanOrEqual(1);
    }
  });

  it('the pitch is that of the requested frequency (within 3%)', () => {
    for (const freq of [220, 330, 523]) {
      const out = pluckSamples(freq, SR, 0.6, { rng: mulberry32(freq) });
      // skips the start, where the initial noise has not turned into a tone yet
      const tail = out.subarray(Math.round(SR * 0.1));
      const measured = fundamentalHz(tail, freq * 0.8, freq * 1.2);
      expect(Math.abs(measured - freq) / freq).toBeLessThan(0.03);
    }
  });

  it('the note decays: the end is much weaker than the start', () => {
    const out = pluckSamples(330, SR, 0.6, { rng: mulberry32(3) });
    const head = out.subarray(0, Math.round(SR * 0.1));
    const tail = out.subarray(Math.round(SR * 0.4), Math.round(SR * 0.5));
    expect(rms(tail)).toBeLessThan(rms(head) * 0.5);
  });

  it('the same seed gives the same sound; different seeds give different sounds', () => {
    expect(pluckSamples(330, SR, 0.2, { rng: mulberry32(5) })).toEqual(pluckSamples(330, SR, 0.2, { rng: mulberry32(5) }));
    expect(pluckSamples(330, SR, 0.2, { rng: mulberry32(5) })).not.toEqual(pluckSamples(330, SR, 0.2, { rng: mulberry32(6) }));
  });

  it('ends in silence (no click at the end of the note)', () => {
    const out = pluckSamples(330, SR, 0.3, { rng: mulberry32(9) });
    expect(Math.abs(out[out.length - 1])).toBeLessThan(0.001);
  });
});
