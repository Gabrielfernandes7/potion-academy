// Music load tests: note and voice budget, and release of audio nodes.
// They do not use real WebAudio: a fake context counts how many nodes are created and how many
// stay connected after each sound ends (that is what caused the slowdown).
import { describe, expect, it } from 'vitest';
import { audio, release } from '../src/audio/AudioEngine';
import { FakeContext, FakeNode } from './helpers/fakeAudio';
import { barSteps, TRACKS, Track, generateBar, mulberry32, MelodyState } from '../src/audio/tracks';

// nodes still connected to some output (the "live" state of the graph)
const connected = (ctx: FakeContext): number => ctx.nodes.filter(n => n.outs.size > 0).length;

// Plays bars of a track on the given context, like the scheduler does; returns the number of notes.
function playBarsOn(ctx: FakeContext, track: Track, bars: number): number {
  // the base graph is built once per context (0 bars = build only)
  if (ctx.nodes.length === 0) audio.attachContext(ctx as unknown as AudioContext);
  const stepDur = 60 / track.bpm / 2;
  const rng = mulberry32(11);
  const melody: MelodyState = { idx: 3 };
  let notes = 0;
  for (let b = 0; b < bars; b++) {
    for (const ev of generateBar(track, b, rng, melody)) {
      audio.playNote(ev, 0.01 + (b * barSteps(track) + ev.step) * stepDur, stepDur);
      notes++;
    }
  }
  return notes;
}

describe('load: note budget', () => {
  const ALL = TRACKS;

  it('each track stays below 4 notes per second (60 s average)', () => {
    for (const track of ALL) {
      const stepDur = 60 / track.bpm / 2;
      const barSec = barSteps(track) * stepDur;
      const bars = Math.ceil(60 / barSec);
      const rng = mulberry32(3);
      const melody: MelodyState = { idx: 3 };
      let notes = 0;
      for (let b = 0; b < bars; b++) notes += generateBar(track, b, rng, melody).length;
      expect(notes / (bars * barSec), track.id).toBeLessThan(4);
    }
  });

  it('at most 12 voices sounding at the same time', () => {
    for (const track of ALL) {
      const stepDur = 60 / track.bpm / 2;
      const rng = mulberry32(5);
      const melody: MelodyState = { idx: 3 };
      const spans: Array<[number, number]> = [];
      for (let b = 0; b < 16; b++) {
        for (const ev of generateBar(track, b, rng, melody)) {
          const start = (b * barSteps(track) + ev.step) * stepDur;
          spans.push([start, start + ev.steps * stepDur]);
        }
      }
      let peak = 0;
      for (const [s] of spans) {
        const alive = spans.filter(([a, e]) => a <= s && s < e).length;
        peak = Math.max(peak, alive);
      }
      expect(peak, track.id).toBeLessThanOrEqual(12);
    }
  });
});

describe('load: audio nodes', () => {
  it('each note creates at most 6 nodes', () => {
    const ctx = new FakeContext();
    playBarsOn(ctx, TRACKS[0], 0);
    const base = ctx.nodes.length;
    const notes = playBarsOn(ctx, TRACKS[0], 8);
    expect(notes).toBeGreaterThan(0);
    expect((ctx.nodes.length - base) / notes).toBeLessThanOrEqual(6);
  });

  it('when the notes end, no node stays connected to the graph', () => {
    const ctx = new FakeContext();
    playBarsOn(ctx, TRACKS[1], 0);
    const base = connected(ctx);
    playBarsOn(ctx, TRACKS[1], 40);
    expect(connected(ctx)).toBeGreaterThan(base); // the notes are playing
    // simulates the end of every sound
    for (const n of ctx.nodes) n.onended?.();
    expect(connected(ctx)).toBeLessThanOrEqual(base);
  });

  it('release() disconnects the node from every output', () => {
    const a = new FakeNode('a');
    const b = new FakeNode('b');
    a.connect(b);
    release(a as unknown as AudioNode);
    expect(a.outs.size).toBe(0);
  });
});
