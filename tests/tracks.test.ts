import { describe, expect, it } from 'vitest';
import {
  SCENE_TRACKS, STEPS_PER_BAR, TRACKS, generateBar, midiToHz, mulberry32, trackById,
} from '../src/audio/tracks';
import { STAGES } from '../src/game/stages/index';

const pc = (m: number): number => ((m % 12) + 12) % 12;

describe('faixas', () => {
  it('há uma faixa por parte do jogo, com ids únicos e andamento calmo', () => {
    expect(TRACKS).toHaveLength(7); // as seis de antes mais a da Torre (perigo, cordas pinçadas)
    expect(new Set(TRACKS.map(t => t.id)).size).toBe(TRACKS.length);
    for (const t of TRACKS) {
      expect(t.bpm).toBeGreaterThanOrEqual(50);
      expect(t.bpm).toBeLessThanOrEqual(96); // a Torre é a mais rápida (96), aprovada no piloto
    }
  });

  it('cada cena do jogo aponta para uma faixa que existe', () => {
    for (const id of Object.values(SCENE_TRACKS)) expect(trackById(id), id).toBeDefined();
  });

  it('cada fase tem a faixa da cena correspondente', () => {
    // Névoa (2) usa a do salão (stage2); a Escadaria, o Corredor e a Antecâmara (4 a 6) usam a da Torre; o Poço (3) e o Duelo (7) a do duelo
    const map: Record<number, keyof typeof SCENE_TRACKS> = { 0: 'stage1', 1: 'stage2', 2: 'stage2', 3: 'stage3', 4: 'torre', 5: 'torre', 6: 'torre', 7: 'stage3', 8: 'stage1', 9: 'stage2', 10: 'stage2', 11: 'stage3', 12: 'stage2', 13: 'stage1', 14: 'stage2', 15: 'stage3', 16: 'stage4', 17: 'stage4', 18: 'stage4', 19: 'stage4' };
    STAGES.forEach((s, i) => {
      expect(s.track).toBe(SCENE_TRACKS[map[i]]);
    });
  });
});

describe('generateBar', () => {
  it('mesma semente gera a mesma música; sementes diferentes variam', () => {
    const track = TRACKS[0];
    const run = (seed: number) => {
      const rng = mulberry32(seed);
      const state = { idx: 3 };
      return Array.from({ length: 8 }, (_, b) => generateBar(track, b, rng, state));
    };
    expect(run(1)).toEqual(run(1));
    expect(run(1)).not.toEqual(run(2));
  });

  it('melodia e sinos usam só notas da escala ou do acorde, dentro do compasso', () => {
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
          expect(ev.step).toBeLessThan(STEPS_PER_BAR);
          if (ev.voice === 'melody' || ev.voice === 'bell' || ev.voice === 'pluck') expect(allowed.has(pc(ev.midi))).toBe(true);
        }
      }
    }
  });

  it('todo compasso tem pad com o acorde inteiro e baixo audível (MIDI >= 36)', () => {
    for (const track of TRACKS) {
      const events = generateBar(track, 0, mulberry32(3), { idx: 3 });
      expect(events.filter(e => e.voice === 'pad')).toHaveLength(track.chords[0].tones.length);
      for (const e of events.filter(e => e.voice === 'bass')) expect(e.midi).toBeGreaterThanOrEqual(36);
    }
  });
});

describe('midiToHz', () => {
  it('lá central = 440 Hz', () => {
    expect(midiToHz(69)).toBeCloseTo(440, 6);
    expect(midiToHz(81)).toBeCloseTo(880, 6);
  });
});

describe('trilha da Torre (ostinato de cordas pinçadas)', () => {
  const torre = trackById('torre')!;

  it('usa o estilo ostinato e a voz de corda pinçada, com a célula do piloto', () => {
    expect(torre.style).toBe('ostinato');
    expect(torre.pattern).toBeDefined();
    expect(torre.variation).toBeDefined();
    const events = generateBar(torre, 0, mulberry32(11), { idx: 3 });
    const plucks = events.filter(e => e.voice === 'pluck');
    expect(plucks.length).toBeGreaterThan(0);
    // o tempo forte (colcheia 0) sempre toca quando a célula tem nota ali
    expect(plucks.some(e => e.step === 0)).toBe(true);
  });

  it('a variação do quarto compasso é diferente da célula (a repetição não soa igual)', () => {
    expect(torre.variation).not.toEqual(torre.pattern);
    const run = (bar: number) => generateBar(torre, bar, mulberry32(4), { idx: 3 }).filter(e => e.voice === 'pluck').map(e => `${e.step}:${e.midi}`);
    expect(run(0)).not.toEqual(run(3));
  });

  it('é distinta das outras faixas em andamento, compasso de notas e timbre', () => {
    const others = TRACKS.filter(t => t.id !== 'torre');
    for (const t of others) expect(t.bpm).not.toBe(torre.bpm);
    expect(others.some(t => t.style === 'ostinato')).toBe(false);
  });
});
