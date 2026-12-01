// Renders a track to WAV to listen outside the game.
// Usage: npx vite-node scripts/renderTrack.ts <track-id> <file.wav> [bars] [seed]
// Ex.: npx vite-node scripts/renderTrack.ts torre /caminho/torre.wav 16 7
//
// An approximation for listening, not the game sound: pad and bass are simple sines, the plucked string
// uses the same pluckSamples as the game, and there is NO reverb nor the output chain filter. To judge the
// real sound, play it in the game; to compare tracks and rhythms, this WAV is enough.
import { writeFileSync } from 'node:fs';
import { PLUCK_TIMBRES, pluckSamples } from '../src/audio/instruments';
import { barSteps, generateBar, midiToHz, mulberry32, trackById, type Track } from '../src/audio/tracks';

const SR = 44100;

function renderTrack(track: Track, bars: number, seed: number): Float32Array {
  const stepDur = 60 / track.bpm / 2;
  const total = Math.ceil(bars * barSteps(track) * stepDur * SR) + SR; // a 1 s tail
  const out = new Float32Array(total);
  const rng = mulberry32(seed);
  const melody = { idx: 3 };

  const add = (start: number, samples: Float32Array, gain: number) => {
    const at = Math.round(start * SR);
    for (let i = 0; i < samples.length && at + i < total; i++) out[at + i] += samples[i] * gain;
  };

  for (let bar = 0; bar < bars; bar++) {
    const events = generateBar(track, bar, rng, melody);
    for (const ev of events) {
      const t = (bar * barSteps(track) + ev.step) * stepDur;
      const freq = midiToHz(ev.midi);
      const dur = ev.steps * stepDur;
      if (ev.voice === 'pluck') {
        add(t, pluckSamples(freq, SR, dur * 1.5, { rng }), 0.5);
      } else if (ev.voice === 'harp') {
        add(t, pluckSamples(freq, SR, Math.max(1.2, dur * 2), { ...PLUCK_TIMBRES.harp, rng }), 0.4);
      } else if (ev.voice === 'harpsi') {
        add(t, pluckSamples(freq, SR, Math.max(0.35, dur * 1.2), { ...PLUCK_TIMBRES.harpsi, rng }), 0.45);
        if (ev.midi < 84) add(t, pluckSamples(freq * 2, SR, Math.max(0.3, dur), { ...PLUCK_TIMBRES.harpsi, rng }), 0.12);
      } else if (ev.voice === 'pad' || ev.voice === 'bass' || ev.voice === 'flute') {
        const n = Math.round(dur * (ev.voice === 'flute' ? 1.6 : 1.1) * SR);
        const s = new Float32Array(n);
        const attack = ev.voice === 'pad' ? 0.9 : ev.voice === 'flute' ? 0.09 : 0.06;
        for (let i = 0; i < n; i++) {
          const env = Math.min(1, i / (attack * SR)) * Math.pow(1 - i / n, 1.5);
          s[i] = Math.sin((2 * Math.PI * freq * i) / SR) * env;
        }
        add(t, s, ev.voice === 'pad' ? 0.12 : ev.voice === 'flute' ? 0.4 : 0.35);
      }
      // melody and bells are not part of this approximation
    }
  }

  // normalizes to -1 dBFS (peak) without clipping
  let peak = 0;
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  const gain = peak > 0 ? 0.89 / peak : 1;
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

// WAV PCM 16 bits, mono
function toWav(samples: Float32Array, sampleRate: number): Buffer {
  const dataBytes = samples.length * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

const [, , id, file, barsArg, seedArg] = process.argv;
const track = id ? trackById(id) : undefined;
if (!track || !file) {
  console.error('Uso: npx vite-node scripts/renderTrack.ts <id-da-faixa> <arquivo.wav> [compassos] [semente]');
  process.exit(1);
}
const bars = Number(barsArg ?? 16);
const seed = Number(seedArg ?? 1);
writeFileSync(file, toWav(renderTrack(track, bars, seed), SR));
console.log(`${track.name}: ${bars} compassos, semente ${seed}, ${(bars * barSteps(track) * 60 / track.bpm / 2).toFixed(1)} s -> ${file}`);
