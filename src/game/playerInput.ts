// Choosing Roo's step from the keys (pure rule, no Phaser).
// The last arrow pressed wins; if it is still held, Roo keeps following it; otherwise the first held one counts.
export interface Dir { x: number; y: number }
export interface DirFlags { up: boolean; down: boolean; left: boolean; right: boolean }

/** The direction of the just-pressed arrow; with no new arrow, keeps the previous one. */
export function nextLastDir(last: Dir, just: DirFlags): Dir {
  if (just.up) return { x: 0, y: -1 };
  if (just.down) return { x: 0, y: 1 };
  if (just.left) return { x: -1, y: 0 };
  if (just.right) return { x: 1, y: 0 };
  return last;
}

/** Where to take the next step (or null, if no arrow is held). */
export function chooseMove(last: Dir, held: DirFlags): Dir | null {
  const lastHeld =
    (last.x === 0 && last.y === -1 && held.up) ||
    (last.x === 0 && last.y === 1 && held.down) ||
    (last.x === -1 && last.y === 0 && held.left) ||
    (last.x === 1 && last.y === 0 && held.right);
  if (lastHeld) return { x: last.x, y: last.y };
  if (held.up) return { x: 0, y: -1 };
  if (held.down) return { x: 0, y: 1 };
  if (held.left) return { x: -1, y: 0 };
  if (held.right) return { x: 1, y: 0 };
  return null;
}
