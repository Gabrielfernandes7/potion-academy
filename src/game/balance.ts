// Balance rules (pure, testable). See docs/10-equilibrio.md.
import type { BombDef } from '../config';

// "b dominates a" when b is at least as good as a in everything and better in something.
// A potion dominated by a cheaper one would have no reason to exist; the tests prevent that.
export function dominates(b: BombDef, a: BombDef): boolean {
  const atLeast =
    b.radius >= a.radius &&
    b.fuse <= a.fuse &&
    (b.pierce === true || a.pierce !== true) &&
    (b.remote === true || a.remote !== true);
  const better =
    b.radius > a.radius ||
    b.fuse < a.fuse ||
    (b.pierce === true && a.pierce !== true) ||
    (b.remote === true && a.remote !== true);
  return atLeast && better;
}

// Tiles hit by a cross explosion of range r (no obstacles).
export function crossTiles(radius: number): number {
  return 4 * radius + 1;
}
