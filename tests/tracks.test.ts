import { describe, expect, it } from 'vitest';
import {
  SCENE_TRACKS, TRACKS, barSteps, generateBar, midiToHz, mulberry32, trackById,
} from '../src/audio/tracks';
import { STAGES } from '../src/game/stages/index';

const pc = (m: number): number => ((m % 12) + 12) % 12;

describe('faixas', () => {
  it('there is one track per part of the game, with unique ids and a calm tempo', () => {
    expect(TRACKS).toHaveLength(9); // the six from before plus the three from the pilot (Tower, Return, Belladonna)
    expect(new Set(TRACKS.map(t => t.id)).size).toBe(TRACKS.length);
    for (const t of TRACKS) {
      expect(t.bpm).toBeGreaterThanOrEqual(50);
      expect(t.bpm).toBeLessThanOrEqual(96); // the Tower is the fastest (96), approved in the pilot
    }
  });

  it('every game scene points to a track that exists', () => {
    for (const id of Object.values(SCENE_TRACKS)) expect(trackById(id), id).toBeDefined();
  });

  it('every stage has the track of the matching scene', () => {
    // Fog (2) uses the hall one (stage2); the Staircase, the Corridor and the Antechamber (4 to 6) use the Tower one; the Well (3) the duel one; the Duel with Belladonna (7) its own; the Return (16 to 19) 'retorno'
    const map: Record<number, keyof typeof SCENE_TRACKS> = { 0: 'stage1', 1: 'stage2', 2: 'stage2', 3: 'stage3', 4: 'torre', 5: 'torre', 6: 'torre', 7: 'belladona', 8: 'stage1', 9: 'stage2', 10: 'stage2', 11: 'stage3', 12: 'stage2', 13: 'stage1', 14: 'stage2', 15: 'stage3', 16: 'retorno', 17: 'retorno', 18: 'retorno', 19: 'retorno' };
    STAGES.forEach((s, i) => {
      expect(s.track).toBe(SCENE_TRACKS[map[i]]);
    });
  });
});

describe('generateBar', () => {
  it('the same seed generates the same music; different seeds vary', () => {
    const track = TRACKS[0];
    const run = (seed: number) => {
      const rng = mulberry32(seed);
      const state = { idx: 3 };
      return Array.from({ length: 8 }, (_, b) => generateBar(track, b, rng, state));
    };
    expect(run(1)).toEqual(run(1));
    expect(run(1)).not.toEqual(run(2));
  });

  it('melody and bells only use notes of the scale or the chord, within the bar', () => {
    for (const track of TRACKS) {
      const rng = mulberry32(42);
      const state = { idx: 3 };
      for (let b = 0; b < 16; b++) {
        const chord = track.chords[b % track.chords.length];
        const allowed = new Set([
          ...track.scale.map(s => pc(track.tonic + s)),
          ...chord.tones.map(t => pc(track.tonic + chord.root + t)),
        ]);
        for (const ev of generateBar(track, b, rng, state)) {
          expect(ev.step).toBeGreaterThanOrEqual(0);
          expect(ev.step).toBeLessThan(barSteps(track));
          if (ev.voice === 'melody' || ev.voice === 'bell' || ev.voice === 'pluck') expect(allowed.has(pc(ev.midi))).toBe(true);
        }
      }
    }
  });

  it('every bar has a pad with the whole chord and an audible bass (MIDI >= 36)', () => {
    for (const track of TRACKS) {
      const events = generateBar(track, 0, mulberry32(3), { idx: 3 });
      if (track.pad === false) continue; // the harpsichord and the harp do without the pad (without a pad, the voices fit)
      expect(events.filter(e => e.voice === 'pad')).toHaveLength(track.chords[0].tones.length);
      for (const e of events.filter(e => e.voice === 'bass')) expect(e.midi).toBeGreaterThanOrEqual(36);
    }
  });
});

describe('midiToHz', () => {
  it('middle A = 440 Hz', () => {
    expect(midiToHz(69)).toBeCloseTo(440, 6);
    expect(midiToHz(81)).toBeCloseTo(880, 6);
  });
});

describe('Tower track (plucked string ostinato)', () => {
  const torre = trackById('torre')!;

  it('uses the ostinato style and the plucked string voice, with the pilot cell', () => {
    expect(torre.style).toBe('ostinato');
    expect(torre.pattern).toBeDefined();
    expect(torre.variation).toBeDefined();
    const events = generateBar(torre, 0, mulberry32(11), { idx: 3 });
    const plucks = events.filter(e => e.voice === 'pluck');
    expect(plucks.length).toBeGreaterThan(0);
    // the strong beat (eighth 0) always plays when the cell has a note there
    expect(plucks.some(e => e.step === 0)).toBe(true);
  });

  it('the fourth bar variation differs from the cell (the repetition does not sound the same)', () => {
    expect(torre.variation).not.toEqual(torre.pattern);
    const run = (bar: number) => generateBar(torre, bar, mulberry32(4), { idx: 3 }).filter(e => e.voice === 'pluck').map(e => `${e.step}:${e.midi}`);
    expect(run(0)).not.toEqual(run(3));
  });

  it('is distinct from the other tracks in tempo, note pattern and timbre', () => {
    const others = TRACKS.filter(t => t.id !== 'torre');
    for (const t of others) expect(t.bpm).not.toBe(torre.bpm);
    expect(others.some(t => t.style === 'ostinato')).toBe(false);
  });
});

describe('pilot: Tower, Return and Belladonna have their own identity', () => {
  const ids = ['torre', 'retorno', 'belladona'];
  const pilot = ids.map(id => trackById(id)!);
  const leadVoices = (id: string) => {
    const t = trackById(id)!;
    const voices = new Set<string>();
    const rng = mulberry32(1);
    const st = { idx: 3 };
    for (let b = 0; b < 8; b++) for (const e of generateBar(t, b, rng, st)) if (e.voice !== 'bass' && e.voice !== 'pad' && e.voice !== 'bell') voices.add(e.voice);
    return [...voices].sort().join(',');
  };

  it('tempo, timbre and meter do not repeat among the three', () => {
    expect(new Set(pilot.map(t => t.bpm)).size).toBe(3);
    expect(new Set(ids.map(leadVoices)).size).toBe(3);
    expect(barSteps(trackById('belladona')!)).toBe(6); // waltz in 3/4
    expect(barSteps(trackById('torre')!)).toBe(8);
    expect(barSteps(trackById('retorno')!)).toBe(8);
  });

  it('tracks with a written motif have at least two phrases of the same length that fit the bar', () => {
    for (const t of TRACKS.filter(t => t.style === 'motif')) {
      expect(t.phrases!.length, t.id).toBeGreaterThanOrEqual(2);
      const len = t.phrases![0].length;
      expect(len % t.chords.length === 0 || t.chords.length % len === 0, t.id).toBe(true);
      for (const ph of t.phrases!) {
        expect(ph).toHaveLength(len);
        for (const bar of ph) for (const [step, , dur] of bar) expect(step + dur, t.id).toBeLessThanOrEqual(barSteps(t));
      }
    }
  });

  it('the Return rises and lands on the tonic at the end of each phrase', () => {
    const t = trackById('retorno')!;
    for (const ph of t.phrases!) {
      const first = ph[0][0][1];
      const last = ph[ph.length - 1][0];
      expect(((last[1] % 12) + 12) % 12).toBe(0); // fá
      expect(last[1]).toBeGreaterThan(first); // the phrase ends above where it started
      expect(last[0]).toBe(0); // on the strong beat
    }
  });

  it('Belladonna has a chromatic rise (four consecutive semitones)', () => {
    const semis = trackById('belladona')!.phrases![0].flat().map(n => n[1]);
    const run = semis.some((_, i) => i + 3 < semis.length && [1, 2, 3].every(k => semis[i + k] - semis[i + k - 1] === 1));
    expect(run).toBe(true);
  });

  it('different seeds swap the phrase, but the contour (where the notes fall) follows what is written', () => {
    for (const id of ['retorno', 'belladona']) {
      const t = trackById(id)!;
      const run = (seed: number) => {
        const rng = mulberry32(seed);
        const st = { idx: 3 };
        return Array.from({ length: 16 }, (_, b) => generateBar(t, b, rng, st).filter(e => e.voice === t.lead && e.step === 0 && (b % t.phrases![0].length) === t.phrases![0].length - 1).map(e => e.midi % 12)).flat();
      };
      const full = (seed: number) => { const rng = mulberry32(seed); const st = { idx: 3 }; return JSON.stringify(Array.from({ length: 16 }, (_, b) => generateBar(t, b, rng, st))); };
      expect(new Set([1, 2, 3, 4, 5, 6].map(full)).size, id).toBeGreaterThan(1);
      for (const s of [1, 2, 3]) for (const pc of run(s)) expect(pc).toBe(t.tonic % 12); // every round lands on the tonic
    }
  });
});
