// Plucked-string instruments (Karplus-Strong): a delay line with feedback that turns into a
// note with a noise attack and natural decay. The pure part (pluckSamples) does not use WebAudio and is tested;
// playPluck connects the result to the sound graph (synth.ts).
import type { Graph } from './synth';
import { sampleVoice } from './synth';

export interface PluckOptions {
  rng?: () => number; // source of the initial noise (with a seed, the note is reproducible)
  damping?: number; // 0 to 1: how much the string loses per pass (close to 1 = long decay)
  // 0 to 0.5: how much the loop filter darkens the string. 0.5 = simple average (harp, lute);
  // close to 0 the brightness lasts longer (harpsichord, which plucks the string with a quill).
  stretch?: number;
}

// Ready-made timbres per instrument (just numbers; the string is the same).
export const PLUCK_TIMBRES = {
  pluck: { damping: 0.996, stretch: 0.5 }, // Tower string
  harp: { damping: 0.998, stretch: 0.5 }, // harpa: queda longa e escura
  harpsi: { damping: 0.985, stretch: 0.12 }, // cravo: brilhante e curto
} as const satisfies Record<string, PluckOptions>;
export type PluckTimbre = keyof typeof PLUCK_TIMBRES;

// Samples of a plucked string with the given frequency and duration. Output between -1 and 1.
export function pluckSamples(
  freq: number, sampleRate: number, seconds: number, opts: PluckOptions = {},
): Float32Array<ArrayBuffer> {
  const rng = opts.rng ?? Math.random;
  const damping = opts.damping ?? 0.996;
  const stretch = opts.stretch ?? 0.5;
  const length = Math.max(2, Math.round(sampleRate / freq)); // delay line length = one period
  const ring = new Float32Array(length);
  for (let i = 0; i < length; i++) ring[i] = rng() * 2 - 1;

  const total = Math.max(1, Math.round(sampleRate * seconds));
  const out = new Float32Array(new ArrayBuffer(total * 4));
  let idx = 0;
  for (let i = 0; i < total; i++) {
    const current = ring[idx];
    out[i] = current;
    // average of two neighbouring samples: the low-pass filter that makes the string darken over time
    ring[idx] = ((1 - stretch) * current + stretch * ring[(idx + 1) % length]) * damping;
    idx = (idx + 1) % length;
  }
  // short ramp at the end: avoids a click when the note ends
  const fade = Math.min(total, Math.round(sampleRate * 0.01));
  for (let i = 0; i < fade; i++) out[total - 1 - i] *= i / fade;
  return out;
}

// Buffer cache: the same note (pitch and duration) does not need to be synthesized again every bar.
const CACHE_LIMIT = 48;
const cache = new Map<string, AudioBuffer>();

// Plays a plucked note at the given time. Only creates WebAudio nodes; synthesis comes from pluckSamples.
export function playPluck(
  g: Graph, freq: number, time: number, seconds: number, gain: number, send = 0.3, timbre: PluckTimbre = 'pluck',
): void {
  const key = `${timbre}:${freq.toFixed(1)}:${seconds.toFixed(2)}`;
  let buffer = cache.get(key);
  if (!buffer) {
    const samples = pluckSamples(freq, g.ctx.sampleRate, seconds, PLUCK_TIMBRES[timbre]);
    buffer = g.ctx.createBuffer(1, samples.length, g.ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, buffer);
  }
  sampleVoice(g, buffer, time, seconds, { gain, bus: 'music', send });
}
