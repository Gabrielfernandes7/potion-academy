// Audio engine: the browser context, music and effects flags, and the track scheduler.
// The sound building blocks live in synth.ts (primitives) and sounds.ts (which sounds play and how they sound).
// Music (enabled/playing) and effects (sfx) are independent flags.
// sfx is turned on by the first click on JOGAR/COMEÇAR.
import type { ElementId } from '../config';
import { MelodyState, NoteEvent, Track, barSteps, generateBar, midiToHz, mulberry32, trackById } from './tracks';
import { createGraph, voice, type Graph } from './synth';
import { playPluck } from './instruments';
import { gameOverJingle, playSfx, winJingle, type SfxName } from './sounds';

export type { SfxName } from './sounds';
export { release } from './synth';

type WebkitWindow = { webkitAudioContext?: typeof AudioContext };

const MUSIC_LEVEL = 0.55;
const SFX_LEVEL = 0.9; // the same value as sfxBus in synth.ts
// Schedules notes 1 s ahead: browsers throttle timers in background tabs
// and, with a short lead, the music silently dropped out.
const LOOKAHEAD_S = 1.0;
const SCHEDULER_MS = 100;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private graph: Graph | null = null;

  playing = false;
  enabled = false;
  sfx = false;
  private musicVolume = 1; // player's choice (0 to 1), multiplies the music level
  private sfxVolume = 1; // same for the effects

  // music
  private track: Track | null = null;
  private seed = 1;
  private rng: () => number = Math.random;
  private melody: MelodyState = { idx: 3 };
  private bar = 0;
  private step = 0;
  private barEvents: NoteEvent[] = [];
  private nextTime = 0;
  private scheduler: ReturnType<typeof setInterval> | null = null;
  private switchTimer: ReturnType<typeof setTimeout> | null = null;

  // called when the track changes (name) or the music stops (null); the UI shows the name
  onTrackChange: ((name: string | null) => void) | null = null;
  // called when the music starts (true) or stops (false); the UI updates the sound button with it
  onPlayingChange: ((playing: boolean) => void) | null = null;

  constructor(private readonly makeContext?: () => AudioContext) {}

  // ------------------------------------------------------------------ contexto

  private ensureContext(): boolean {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext ?? (window as unknown as WebkitWindow).webkitAudioContext;
        if (!this.makeContext && !Ctor) return false;
        this.ctx = this.makeContext ? this.makeContext() : new (Ctor as typeof AudioContext)({ latencyHint: 'interactive' });
        this.graph = createGraph(this.ctx);
        this.applySfxVolume();
        // the browser may suspend audio on its own (tab switch, power saving, phone call)
        this.ctx.onstatechange = () => this.resumeIfNeeded();
      } catch {
        this.ctx = null;
        return false;
      }
    }
    this.resumeContext();
    return true;
  }

  // The browser keeps the context "suspended" until a player gesture (and suspends it again on tab switch,
  // power saving or a call). Resuming may be refused: the next attempt comes with the next gesture.
  private resumeContext(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running') return;
    try {
      void Promise.resolve(ctx.resume()).catch(() => { /* no gesture yet: try again later */ });
    } catch {
      // idem
    }
  }

  // Uses an existing context (tests and benchmarks): builds the audio chain on it.
  attachContext(ctx: AudioContext): void {
    this.ctx = ctx;
    this.graph = createGraph(ctx);
    this.applySfxVolume();
  }

  // Creates/resumes the AudioContext. Must be called inside a click (a browser requirement).
  unlock(): void {
    this.ensureContext();
    this.resumeIfNeeded();
  }

  // If music or effects should be sounding but the context is suspended, resume it. (Previously only music resumed:
  // with music off and EFFECTS on, sound did not come back after a suspension.)
  resumeIfNeeded(): void {
    if (this.playing || this.sfx) this.resumeContext();
  }

  // ------------------------------------------------------------------ music

  toggleMusic(): boolean {
    if (this.playing) {
      this.stop();
      this.enabled = false;
    } else {
      this.enabled = true;
      this.start();
    }
    return this.playing;
  }

  start(): void {
    if (this.playing) return;
    if (!this.ensureContext()) return;
    if (!this.track) this.chooseTrack('nocturno');
    this.enabled = true;
    this.playing = true;
    this.beginTrack();
  }

  stop(): void {
    this.playing = false;
    this.onPlayingChange?.(false);
    if (this.switchTimer) {
      clearTimeout(this.switchTimer);
      this.switchTimer = null;
    }
    if (this.scheduler !== null) {
      clearInterval(this.scheduler);
      this.scheduler = null;
    }
    this.fadeMusic(0, 0.3);
    this.onTrackChange?.(null);
  }

  // Plays the track for the current part of the game (menu, stage, ending). If it is already the current track and
  // music is playing, it just continues (no restart). If music is on, it switches with a fade.
  playTrack(id: string): void {
    if (this.playing && this.track?.id === id) return;
    this.chooseTrack(id);
    if (!this.enabled) return;
    if (!this.playing) {
      if (!this.ensureContext()) return;
      this.playing = true;
      this.beginTrack();
      return;
    }
    if (this.switchTimer) clearTimeout(this.switchTimer);
    this.fadeMusic(0, 0.25);
    this.switchTimer = setTimeout(() => {
      this.switchTimer = null;
      if (this.playing) this.beginTrack();
    }, 600);
  }

  get trackName(): string | null {
    return this.track ? this.track.name : null;
  }

  get trackId(): string | null {
    return this.track ? this.track.id : null;
  }

  private chooseTrack(id: string): void {
    this.track = trackById(id) ?? trackById('nocturno') ?? null;
    this.seed = Math.floor(Math.random() * 0xffffffff);
  }

  private fadeMusic(target: number, timeConstant: number): void {
    if (!this.ctx || !this.graph) return;
    const g = this.graph.musicBus.gain;
    g.cancelScheduledValues(this.ctx.currentTime);
    g.setTargetAtTime(Math.max(0.0001, target * this.musicVolume), this.ctx.currentTime, timeConstant);
  }

  /** Music volume (0 to 1): applies immediately, while music plays. */
  setMusicVolume(v: number): void {
    this.musicVolume = Math.min(1, Math.max(0, v));
    if (this.playing) this.fadeMusic(MUSIC_LEVEL, 0.05);
  }

  /** Effects volume (0 to 1). */
  setSfxVolume(v: number): void {
    this.sfxVolume = Math.min(1, Math.max(0, v));
    this.applySfxVolume();
  }

  private applySfxVolume(): void {
    if (!this.ctx || !this.graph) return;
    this.graph.sfxBus.gain.setValueAtTime(SFX_LEVEL * this.sfxVolume, this.ctx.currentTime);
  }

  private beginTrack(): void {
    const ctx = this.ctx;
    const track = this.track;
    if (!ctx || !track) return;
    if (this.scheduler !== null) clearInterval(this.scheduler);
    this.rng = mulberry32(this.seed);
    this.melody = { idx: 3 };
    this.bar = 0;
    this.step = 0;
    this.barEvents = [];
    this.nextTime = ctx.currentTime + 0.1;
    this.fadeMusic(MUSIC_LEVEL, 0.8); // entra devagar
    this.onTrackChange?.(track.name);
    this.onPlayingChange?.(true);
    this.scheduler = setInterval(() => this.schedule(), SCHEDULER_MS);
    this.schedule();
  }

  private schedule(): void {
    const ctx = this.ctx;
    const track = this.track;
    if (!ctx || !track || !this.playing) return;
    const stepDur = 60 / track.bpm / 2; // colcheia
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_S) {
      const s = this.step % barSteps(track);
      if (s === 0) {
        this.barEvents = generateBar(track, this.bar, this.rng, this.melody);
        this.bar++;
      }
      for (const ev of this.barEvents) {
        if (ev.step === s) this.playNote(ev, this.nextTime, stepDur);
      }
      this.step++;
      this.nextTime += stepDur;
    }
  }

  // Plays a note at the given time (called by the scheduler; public for load tests and benchmarks).
  playNote(ev: NoteEvent, time: number, stepDur: number): void {
    const g = this.graph;
    if (!g) return;
    const freq = midiToHz(ev.midi);
    const dur = ev.steps * stepDur;
    switch (ev.voice) {
      case 'pad':
        voice(g, freq, time, dur * 1.05, { gain: 0.011, type: 'triangle', attack: 0.9, bus: 'music', send: 0.5 });
        break;
      case 'bass':
        voice(g, freq, time, dur * 1.1, { gain: 0.03, type: 'sine', attack: 0.06, bus: 'music', send: 0.1 });
        break;
      case 'melody':
        voice(g, freq, time, dur * 1.8, { gain: 0.026, type: 'sine', attack: 0.02, bus: 'music', send: 0.45 });
        voice(g, freq * 2, time, dur * 0.9, { gain: 0.005, type: 'sine', attack: 0.02, bus: 'music', send: 0.45 });
        break;
      case 'flute':
        // flute: pure tone, slow attack so the breath comes in, a touch of harmonic, and the note sustains
        voice(g, freq, time, dur * 1.6, { gain: 0.03, type: 'sine', attack: 0.09, bus: 'music', send: 0.35 });
        voice(g, freq * 2, time, dur * 0.8, { gain: 0.004, type: 'sine', attack: 0.12, bus: 'music', send: 0.3 });
        break;
      case 'pluck':
        // plucked string (Karplus-Strong): noise attack and natural decay; the note rings a little past the step
        playPluck(g, freq, time, dur * 1.5, 0.05, 0.35);
        break;
      case 'harp':
        // harp (long-decay Karplus-Strong): the Return arpeggio, sounding under the flute
        playPluck(g, freq, time, Math.max(1.2, dur * 2), 0.04, 0.45, 'harp');
        break;
      case 'harpsi':
        // harpsichord: bright, short string, with the 4-foot register (one octave up, softer)
        playPluck(g, freq, time, Math.max(0.35, dur * 1.2), 0.045, 0.25, 'harpsi');
        if (ev.midi < 84) playPluck(g, freq * 2, time, Math.max(0.3, dur), 0.012, 0.25, 'harpsi');
        break;
      case 'bell':
        voice(g, freq, time, 1.9, { gain: 0.02, type: 'sine', attack: 0.006, bus: 'music', send: 0.6 });
        voice(g, freq * 2.01, time, 1.0, { gain: 0.006, type: 'sine', attack: 0.006, bus: 'music', send: 0.6 });
        break;
    }
  }

  // ------------------------------------------------------------------ efeitos

  // variant: element of the potion or form (changes the timbre).
  play(name: SfxName, variant?: ElementId): void {
    if (!this.sfx) return;
    if (!this.ctx) this.ensureContext();
    if (!this.ctx || !this.graph) return;
    // With the context suspended the sound would queue and play all at once on resume: better to skip this
    // efeito e pedir a retomada.
    if (this.ctx.state !== 'running') { this.resumeContext(); return; }
    playSfx(this.graph, name, this.ctx.currentTime, variant);
  }

  playWinMusic(): void {
    if (!this.sfx) return;
    this.stop();
    if (!this.ensureContext() || !this.ctx || !this.graph) return;
    winJingle(this.graph, this.ctx.currentTime + 0.05);
  }

  playGameOverMusic(): void {
    if (!this.sfx) return;
    this.stop();
    if (!this.ensureContext() || !this.ctx || !this.graph) return;
    gameOverJingle(this.graph, this.ctx.currentTime + 0.05);
  }
}

export const audio = new AudioEngine();
