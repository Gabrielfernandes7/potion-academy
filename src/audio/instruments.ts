// Instrumentos de corda pinçada (Karplus-Strong): uma linha de atraso com realimentação, que vira uma
// nota com ataque de ruído e queda natural. A parte pura (pluckSamples) não usa WebAudio e é testada;
// playPluck liga o resultado ao grafo de som (synth.ts).
import type { Graph } from './synth';
import { sampleVoice } from './synth';

export interface PluckOptions {
  rng?: () => number; // fonte do ruído inicial (com semente, a nota é reproduzível)
  damping?: number; // 0 a 1: quanto a corda perde por volta (perto de 1 = queda longa)
}

// Amostras de uma corda pinçada com a frequência e a duração dadas. Saída entre -1 e 1.
export function pluckSamples(
  freq: number, sampleRate: number, seconds: number, opts: PluckOptions = {},
): Float32Array<ArrayBuffer> {
  const rng = opts.rng ?? Math.random;
  const damping = opts.damping ?? 0.996;
  const length = Math.max(2, Math.round(sampleRate / freq)); // tamanho da linha de atraso = um período
  const ring = new Float32Array(length);
  for (let i = 0; i < length; i++) ring[i] = rng() * 2 - 1;

  const total = Math.max(1, Math.round(sampleRate * seconds));
  const out = new Float32Array(new ArrayBuffer(total * 4));
  let idx = 0;
  for (let i = 0; i < total; i++) {
    const current = ring[idx];
    out[i] = current;
    // média de duas amostras vizinhas: é o filtro passa-baixa que faz a corda escurecer com o tempo
    ring[idx] = 0.5 * (current + ring[(idx + 1) % length]) * damping;
    idx = (idx + 1) % length;
  }
  // rampa curta no fim: evita estalo quando a nota acaba
  const fade = Math.min(total, Math.round(sampleRate * 0.01));
  for (let i = 0; i < fade; i++) out[total - 1 - i] *= i / fade;
  return out;
}

// Cache de buffers: a mesma nota (altura e duração) não precisa ser sintetizada de novo a cada compasso.
const CACHE_LIMIT = 48;
const cache = new Map<string, AudioBuffer>();

// Toca uma nota pinçada no tempo dado. Só cria nós WebAudio; a sintese vem de pluckSamples.
export function playPluck(
  g: Graph, freq: number, time: number, seconds: number, gain: number, send = 0.3,
): void {
  const key = `${freq.toFixed(1)}:${seconds.toFixed(2)}`;
  let buffer = cache.get(key);
  if (!buffer) {
    const samples = pluckSamples(freq, g.ctx.sampleRate, seconds);
    buffer = g.ctx.createBuffer(1, samples.length, g.ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, buffer);
  }
  sampleVoice(g, buffer, time, seconds, { gain, bus: 'music', send });
}
