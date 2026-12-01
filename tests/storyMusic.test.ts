import { describe, expect, it } from 'vitest';
import { TRACKS } from '../src/audio/tracks';
import { PASSAGE_CARDS, BELLADONA_CARDS, CHIMERA_CARDS, ENDING_CARDS } from '../src/game/story';
import { STAGES, LAST_STAGE } from '../src/game/stages/index';

describe('track per stage', () => {
  it('Calling, Path, Duel and Road (the Return one) and the Tower have their own tracks; the Fog shares the hall one; the Well uses the duel one and the Duel with Belladonna, its own', () => {
    const tracks = [0, 1, 7, 16, 4].map(i => STAGES[i].track);
    expect(STAGES[2].track).toBe(STAGES[1].track);
    expect(STAGES[5].track).toBe(STAGES[4].track);
    expect(STAGES[6].track).toBe(STAGES[4].track);
    expect(STAGES[3].track).toBe('duelo');
    expect(STAGES[7].track).toBe('belladona');
    expect(new Set(tracks).size).toBe(tracks.length);
  });

  it('the duel is the densest stage track; the Tower is the fastest (danger, approved in the pilot)', () => {
    const phases = STAGES.map(s => TRACKS.find(t => t.id === s.track)!);
    const duel = phases.find(t => t.id === 'duelo')!;
    const torre = phases.find(t => t.id === 'torre')!;
    for (const t of phases) {
      expect(duel.density).toBeGreaterThanOrEqual(t.density);
      if (t.id !== 'torre') expect(torre.bpm).toBeGreaterThanOrEqual(t.bpm);
    }
  });
});

describe('passagens entre fases', () => {
  it('there is a passage after every stage with a door, except the last', () => {
    for (let s = 1; s < LAST_STAGE; s++) {
      if (s === 4 || s === 8 || s === 12 || s === 16) continue; // the bosses have their own farewell (CHIMERA_CARDS, BELLADONA_CARDS)
      expect(PASSAGE_CARDS[s], `fase ${s}`).toBeDefined();
    }
  });

  it('each card has a speaker and text, and the passage is not empty', () => {
    for (const cards of Object.values(PASSAGE_CARDS)) {
      expect(cards.length).toBeGreaterThan(0);
      for (const c of cards) {
        expect(c.speaker.trim()).not.toBe('');
        expect(c.text.trim().length).toBeGreaterThan(20);
      }
    }
  });

  it('the ending and the farewells of Belladonna and the Chimera have cards', () => {
    expect(ENDING_CARDS.length).toBeGreaterThan(0);
    expect(BELLADONA_CARDS.length).toBeGreaterThan(0);
    expect(CHIMERA_CARDS.length).toBeGreaterThan(0);
  });
});
