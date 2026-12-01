// The weakness badge: a small parchment seal with the alchemical glyph of the element that hurts the enemy, sitting over it
// during the match (game/entities/badge.ts says which). Fire and air are upward triangles; water and earth, downward; air and
// earth have the bar. No ☿: the Mercury glyph has a cross, and a cross does not go on an enemy (CLAUDE.md faith rule).
// Texturas: badge_fire, badge_water, badge_earth, badge_air (15 x 15 px).
import type Phaser from 'phaser';
import type { ElementId } from '../config';

type Gfx = Phaser.GameObjects.Graphics;

export const BADGE_SIZE = 15;
export const badgeKey = (el: ElementId): string => `badge_${el}`;

const UP = ['....#....', '...###...', '..#####..', '.#######.', '#########'];
const DOWN = ['#########', '.#######.', '..#####..', '...###...', '....#....'];
const GLYPH: Record<ElementId, { rows: string[]; bar: number | null; color: number }> = {
  fire: { rows: UP, bar: null, color: 0xd6452f },
  water: { rows: DOWN, bar: null, color: 0x2f6fa8 },
  earth: { rows: DOWN, bar: 1, color: 0x4d7a2e },
  air: { rows: UP, bar: 3, color: 0x6b7b8c },
};
const INK = 0x2a1a0e;

function drawBadge(g: Gfx, el: ElementId): void {
  const { rows, bar, color } = GLYPH[el];
  const mid = BADGE_SIZE / 2;
  g.fillStyle(0x3a2a1a); g.fillCircle(mid, mid, mid);
  g.fillStyle(0xf3e3b8); g.fillCircle(mid, mid, mid - 1);
  const ox = 3, oy = 5;
  // dark 1 px outline around the triangle, so it stands out from the parchment
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '#') return;
    g.fillStyle(INK);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(ox + x + dx, oy + y + dy, 1, 1);
  }));
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '#') return;
    g.fillStyle(color);
    g.fillRect(ox + x, oy + y, 1, 1);
  }));
  // the symbol's bar (earth and air) crosses the triangle and goes past the edges
  if (bar !== null) { g.fillStyle(INK); g.fillRect(ox - 1, oy + bar, 11, 1); }
}

export function drawWeaknessBadges(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  for (const el of ['fire', 'water', 'earth', 'air'] as const) {
    g.clear();
    drawBadge(g, el);
    g.generateTexture(badgeKey(el), BADGE_SIZE, BADGE_SIZE);
  }
  g.destroy();
}
