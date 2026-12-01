// Pure rule for time running out: after time is up, Roo loses life at every interval.
// No Phaser: the scene keeps the counter and decides when it counts (`active`).

export interface OvertimeStep {
  timer: number; // next counter value (ms until the next damage)
  hit: boolean;  // true when this step deals damage
}

/** Advances the time-out damage counter by `delta` ms. Stopped (`active` false) changes nothing. */
export function stepOvertime(timer: number, delta: number, interval: number, active: boolean): OvertimeStep {
  if (!active) return { timer, hit: false };
  const next = timer - delta;
  if (next <= 0) return { timer: interval, hit: true };
  return { timer: next, hit: false };
}
