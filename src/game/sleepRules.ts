// Pure rule of Roo's sleep (no Phaser, testable). See game/SleepSystem.ts.
export interface SleepState {
  idleMs: number; // time standing still, without any input
  sleeping: boolean;
  zzzMs: number; // time since the last "z"
}

export type SleepEvent = 'wake' | 'sleep' | 'zzz' | null;

// Advances the state by `delta` ms (mutates `s`) and says what the scene needs to do:
// wake up, fall asleep or let out a "z". `active`: Roo is walking or there is a key/touch.
export function stepSleep(
  s: SleepState, delta: number, active: boolean, sleepAfterMs: number, zzzIntervalMs: number,
): SleepEvent {
  if (active) {
    s.idleMs = 0;
    if (s.sleeping) {
      s.sleeping = false;
      s.zzzMs = 0;
      return 'wake';
    }
    return null;
  }
  s.idleMs += delta;
  if (!s.sleeping) {
    if (s.idleMs >= sleepAfterMs) {
      s.sleeping = true;
      s.zzzMs = zzzIntervalMs; // the first 'z' comes out right away
      return 'sleep';
    }
    return null;
  }
  s.zzzMs += delta;
  if (s.zzzMs >= zzzIntervalMs) {
    s.zzzMs = 0;
    return 'zzz';
  }
  return null;
}
