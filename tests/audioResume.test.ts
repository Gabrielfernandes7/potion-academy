// The browser suspends audio (tab switch, power saving, phone call) and only releases it with a gesture.
// The engine has to ask for a resume also when only EFFECTS are on (music off), and must not
// queue effects on a suspended context. It was one of the possible causes of the "o som não toca" report.
import { beforeEach, describe, expect, it } from 'vitest';
import { audio } from '../src/audio/AudioEngine';
import { FakeContext } from './helpers/fakeAudio';

function fresh(state: 'running' | 'suspended'): FakeContext {
  const ctx = new FakeContext();
  ctx.state = state;
  audio.attachContext(ctx as unknown as AudioContext);
  return ctx;
}

describe('audio: context resume', () => {
  beforeEach(() => {
    audio.stop();
    audio.sfx = false;
    audio.enabled = false;
  });

  it('only effects on: coming back from suspended resumes the context', () => {
    const ctx = fresh('suspended');
    audio.sfx = true;
    audio.resumeIfNeeded();
    expect(ctx.resumeCalls).toBe(1);
    expect(ctx.state).toBe('running');
  });

  it('with no music and no effects, the context is left alone', () => {
    const ctx = fresh('suspended');
    audio.resumeIfNeeded();
    expect(ctx.resumeCalls).toBe(0);
  });

  it('an effect with the context suspended asks for a resume and queues no nodes', () => {
    const ctx = fresh('suspended');
    audio.sfx = true;
    const before = ctx.nodes.length;
    audio.play('bomb');
    expect(ctx.resumeCalls).toBe(1);
    expect(ctx.nodes.length).toBe(before); // nada foi agendado
  });

  it('with the context running, the effect plays (creates nodes)', () => {
    const ctx = fresh('running');
    audio.sfx = true;
    const before = ctx.nodes.length;
    audio.play('bomb');
    expect(ctx.nodes.length).toBeGreaterThan(before);
    expect(ctx.resumeCalls).toBe(0);
  });

  it('effects off neither play nor resume', () => {
    const ctx = fresh('suspended');
    audio.play('bomb');
    expect(ctx.resumeCalls).toBe(0);
  });

  it('a refused resume does not crash the game', () => {
    const ctx = fresh('suspended');
    ctx.resume = () => Promise.reject(new Error('sem gesto'));
    audio.sfx = true;
    expect(() => audio.play('bomb')).not.toThrow();
    expect(() => audio.unlock()).not.toThrow();
  });
});
