// A bot that plays a common stage from start to finish (issue #5), using only the game pure rules: no Phaser, no
// browser, no drawing (runs in milliseconds). Builds the grid like MainScene (buildTiles + door + hidden
// gems), breaks crates with Fire potions, collects the gems and goes to the door. Each objective (game/objective.ts):
//   gems     : collects the 3 gems, as above
//   braziers : lights the braziers with the fire explosion
//   survive  : the stage time runs (at least `ms`) and the bot only needs to reach the door
//   hunt     : assumes the enemies are defeated and only checks the path to the door
//
// What it answers: are the 3 gems and the door reachable on this grid? And how long does a careful,
// SEQUENTIAL player take (one potion at a time, waits for each explosion to end, no power-ups)? If it finishes within the stage time,
// a human finishes too. What it does NOT model: enemies, life, chests and Roo's forms.
import { BLOCK, BOMB_TYPES, BRAZIER, CONFIG, DIRS, EMPTY } from '../../src/config';
import { buildTiles, cellKey, doorCell, isSpawnSafe, type Tiles } from '../../src/game/grid';
import { walkBlast } from '../../src/game/blast';
import { mulberry32 } from '../../src/game/rng';
import { objectiveOf, pickBrazierCells } from '../../src/game/objective';
import type { StageDef } from '../../src/game/stages/types';
import { ENEMY_TYPES, type EnemyKind } from '../../src/game/entities/enemies/defs';
import { canSpawnEnemyAt } from '../../src/game/entities/enemies/enemyRules';
import { PROFILES } from '../../src/game/entities/profiles';

const EXPLOSION_LINGER_MS = 380; // how long the flame stays on the floor (BombSystem)
const SAFETY_MS = 250; // slack: the bot leaves the cross before the fuse runs out

export interface BotResult {
  won: boolean;
  reason: string; // 'porta aberta e alcançada' or what got stuck
  timeMs: number; // time spent until the door (or until stuck), with one potion at a time
  twoBombsMs: number; // the same, with two flasks in play: half of each explosion's wait disappears (the player walks while the other burns)
  bombs: number;
  blocks: number; // caixotes gerados
  gems: number; // gemas recolhidas
  // Path (for the enemy simulation, tests/helpers/threatSim.ts): where Roo walks, at what instant, and where
  // the explosions land. `grid` is the starting grid, before any crate breaks.
  trail: TrailPt[];
  booms: Boom[];
  grid: number[][];
  door: Pt;
  start: SimEnemy[]; // the starting enemies (they spawn before the plan; the flowers are walls to it)
}

// A starting enemy (no Phaser): the spawn position and the state the threat simulation uses.
export interface SimEnemy { kind: EnemyKind; x: number; y: number; hp: number; alive: boolean; timer: number; dir: Pt; chases: boolean }

export interface Pt { x: number; y: number }
export interface TrailPt extends Pt { t: number } // Roo is at (x, y) from instant t (ms)
export interface Boom { t: number; cells: Pt[]; hits: Pt[] } // explosion at instant t: cross, and the crates it breaks

function bfs(
  tiles: Tiles, from: Pt, passable: (x: number, y: number) => boolean, parents?: Map<string, string>,
): Map<string, number> {
  const dist = new Map<string, number>([[cellKey(from.x, from.y), 0]]);
  const queue: Pt[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    const d = dist.get(cellKey(p.x, p.y)) as number;
    for (const [dx, dy] of DIRS) {
      const x = p.x + dx, y = p.y + dy;
      const k = cellKey(x, y);
      if (dist.has(k) || y < 0 || y >= tiles.length || x < 0 || x >= tiles[0].length || !passable(x, y)) continue;
      dist.set(k, d + 1);
      parents?.set(k, cellKey(p.x, p.y));
      queue.push({ x, y });
    }
  }
  return dist;
}

/** The tiles on the path from `from` to `to` (without the origin), in order, from the parents of a breadth-first search. */
function route(parents: Map<string, string>, from: Pt, to: Pt): Pt[] {
  const start = cellKey(from.x, from.y);
  const out: Pt[] = [];
  let k = cellKey(to.x, to.y);
  while (k !== start) {
    const [x, y] = k.split(',').map(Number);
    out.push({ x, y });
    const p = parents.get(k);
    if (p === undefined) break;
    k = p;
  }
  return out.reverse();
}

const keyPt = (k: string): Pt => { const [x, y] = k.split(',').map(Number); return { x, y }; };

/**
 * The starting enemies (each stage `start` rule), on the free tiles, with the same spawn rule as the game
 * (canSpawnEnemyAt). The `every` rules (spawning as crates break) are left out: this is a floor of the pressure.
 */
export function spawnStart(def: StageDef, tiles: Tiles, door: Pt, roll: () => number): SimEnemy[] {
  const { cols, rows } = CONFIG;
  const out: SimEnemy[] = [];
  const dirs: Pt[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  for (const rule of def.enemies) {
    for (let i = 0; i < rule.start; i++) {
      for (let attempt = 0; attempt < 80; attempt++) {
        const x = 1 + Math.floor(roll() * (cols - 2));
        const y = 1 + Math.floor(roll() * (rows - 2));
        const ok = canSpawnEnemyAt(x, y, {
          tile: tiles[y][x], door, player: { x: 1, y: 1 },
          enemyAt: out.some(e => e.alive && e.x === x && e.y === y), bombAt: false,
        });
        if (!ok) continue;
        out.push({
          kind: rule.kind, x, y, hp: PROFILES[rule.kind].maxHp, alive: true, timer: ENEMY_TYPES[rule.kind].moveInterval,
          dir: dirs[Math.floor(roll() * 4)], chases: rule.chase === true,
        });
        break;
      }
    }
  }
  return out;
}

export function playStage(def: StageDef, seed: number): BotResult {
  const { cols, rows } = CONFIG;
  const roll = mulberry32(seed);
  const { tiles, blockKeys } = buildTiles(cols, rows, def.blockChance, (x, y) => isSpawnSafe(x, y, cols, rows), roll);
  const door = doorCell(cols, rows, def.door);
  const objective = objectiveOf(def);
  // braziers stage: the tiles come from the same game rule and each one replaces whatever is on it
  const braziers = new Set<string>();
  if (objective.type === 'braziers') {
    for (const c of pickBrazierCells(tiles, objective.count, door, roll)) {
      tiles[c.y][c.x] = BRAZIER;
      braziers.add(cellKey(c.x, c.y));
    }
  }
  const lit = new Set<string>();
  tiles[door.y][door.x] = EMPTY; // placeDoor: the door takes the tile and removes the crate from it
  const blocks = blockKeys.filter(k => k !== cellKey(door.x, door.y) && !braziers.has(k));
  // assignHiddenGems: shuffles and the first 3 hold the gems
  const shuffled = [...blocks];
  for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  const gemBlocks = new Set(objective.type === 'gems' ? shuffled.slice(0, CONFIG.gemsForDoor) : []);
  const floorGems = new Set<string>();
  const grid = tiles.map(row => [...row]); // the starting grid (the enemy simulation starts from here)
  // the enemies spawn after the grid and the gems (their roll comes last: the grid does not change)
  const start = spawnStart(def, tiles, door, roll);
  const flowers = new Set(start.filter(e => ENEMY_TYPES[e.kind].rooted).map(e => cellKey(e.x, e.y)));

  const step = CONFIG.baseMoveDuration;
  const type = BOMB_TYPES.normal;
  let pos: Pt = { x: 1, y: 1 };
  let time = 0, bombs = 0, gems = 0;
  const trail: TrailPt[] = [{ t: 0, x: pos.x, y: pos.y }];
  const booms: Boom[] = [];
  const walkTo = (cells: Pt[]): void => {
    for (const c of cells) { time += step; trail.push({ t: time, x: c.x, y: c.y }); }
    if (cells.length) pos = cells[cells.length - 1];
  };
  const out = (won: boolean, reason: string): BotResult => ({
    won, reason, timeMs: time, twoBombsMs: time - (bombs * (type.fuse + EXPLOSION_LINGER_MS)) / 2, bombs, blocks: blocks.length, gems,
    trail, booms, grid, door, start,
  });
  const open = (): boolean => {
    if (objective.type === 'gems') return gems >= CONFIG.gemsForDoor;
    if (objective.type === 'braziers') return lit.size >= objective.count;
    return true; // survive and hunt: the objective is met with time and hits; the bot checks the path
  };
  const passable = (x: number, y: number): boolean => {
    if (tiles[y][x] !== EMPTY || flowers.has(cellKey(x, y))) return false;
    return !(x === door.x && y === door.y && !open());
  };

  for (let guard = 0; guard < 400; guard++) {
    const parents = new Map<string, string>();
    const dist = bfs(tiles, pos, passable, parents);
    // 1. the door open and reachable: done
    if (open()) {
      const d = dist.get(cellKey(door.x, door.y));
      if (d !== undefined) {
        walkTo(route(parents, pos, door));
        if (objective.type === 'survive') {
          time = Math.max(time, objective.ms + d * step);
          trail.push({ t: time, x: door.x, y: door.y }); // waits at the door until the stage time
        }
        return out(true, 'porta aberta e alcançada');
      }
      // the door opened, but there are still crates in the way: keeps breaking, toward it
    }
    // 2. a gem on the floor within reach: collects the closest one
    let best: { k: string; d: number } | null = null;
    for (const k of open() ? [] : floorGems) { const d = dist.get(k); if (d !== undefined && (!best || d < best.d)) best = { k, d }; }
    if (best) {
      const [gx, gy] = best.k.split(',').map(Number);
      walkTo(route(parents, pos, { x: gx, y: gy })); floorGems.delete(best.k); gems++;
      continue;
    }
    // 3. places a potion where it breaks the most crates per step walked, with a guaranteed escape
    const getTile = (x: number, y: number): number | null => (y < 0 || y >= rows || x < 0 || x >= cols ? null : tiles[y][x]);
    const doorish = open(); // door open and surrounded: what matters is getting close to it
    const cands: Array<{ at: Pt; hits: string[]; lights: string[]; walk: number; blast: Set<string>; score: number }> = [];
    for (const [k, d] of dist) {
      const [x, y] = k.split(',').map(Number);
      const blast = new Set<string>();
      const hits: string[] = [];
      const lights: string[] = [];
      for (const t of walkBlast(x, y, type.radius, !!type.pierce, getTile)) {
        blast.add(cellKey(t.x, t.y));
        if (t.tile === BLOCK) hits.push(cellKey(t.x, t.y));
        if (t.tile === BRAZIER && !lit.has(cellKey(t.x, t.y))) lights.push(cellKey(t.x, t.y));
      }
      if (!hits.length && !lights.length) continue;
      let score = hits.length * 2 + lights.length * 12 - d * 0.5;
      if (doorish) score = -Math.min(...hits.map(h => { const [hx, hy] = h.split(',').map(Number); return Math.abs(hx - door.x) + Math.abs(hy - door.y); })) * 2 - d * 0.5;
      cands.push({ at: { x, y }, hits, lights, walk: d, blast, score });
    }
    cands.sort((a, b) => b.score - a.score);
    let pick: { at: Pt; hits: string[]; lights: string[]; walk: number; flee: number; blast: Set<string>; fleeTo: Pt; awayParents: Map<string, string> } | null = null;
    for (const c of cands) {
      // escape: leaves through the nearest free tile outside the cross, without passing over the potion
      const awayParents = new Map<string, string>();
      const away = bfs(tiles, c.at, (px, py) => passable(px, py) && !(px === c.at.x && py === c.at.y), awayParents);
      let flee = Infinity;
      let fleeTo: Pt | null = null;
      for (const [ek, ed] of away) {
        if (!c.blast.has(ek) && ed * step + SAFETY_MS <= type.fuse && ed < flee) { flee = ed; fleeTo = keyPt(ek); }
      }
      if (fleeTo) { pick = { ...c, flee, fleeTo, awayParents }; break; }
    }
    if (!pick) {
      const left = [...floorGems].length + gemBlocks.size;
      return out(false, `travou: sem caixote ao alcance (${left} gema(s) fora de alcance, ${gems} recolhida(s))`);
    }
    // walks to the tile, places the potion, escapes along the path outside the cross and waits for the explosion
    walkTo(route(parents, pos, pick.at));
    const placed = time;
    const fleePath = route(pick.awayParents, pick.at, pick.fleeTo);
    fleePath.forEach((c, i) => trail.push({ t: placed + (i + 1) * step, x: c.x, y: c.y }));
    booms.push({ t: placed + type.fuse, cells: [...pick.blast].map(keyPt), hits: pick.hits.map(keyPt) });
    time = placed + type.fuse + EXPLOSION_LINGER_MS;
    trail.push({ t: time, x: pick.fleeTo.x, y: pick.fleeTo.y });
    pos = { x: pick.fleeTo.x, y: pick.fleeTo.y };
    bombs++;
    for (const k of pick.lights) lit.add(k);
    for (const k of pick.hits) {
      const [bx, by] = k.split(',').map(Number);
      tiles[by][bx] = EMPTY;
      if (gemBlocks.has(k)) { gemBlocks.delete(k); floorGems.add(k); }
    }
  }
  return out(false, 'travou: passos demais (bot em laço)');
}

/** Summary of several seeds of a stage. */
export function playMany(def: StageDef, seeds: number[]): { results: BotResult[]; wins: number; worstMs: number; medianMs: number; worstTwoMs: number } {
  const results = seeds.map(s => playStage(def, s));
  const times = results.filter(r => r.won).map(r => r.timeMs).sort((a, b) => a - b);
  const two = results.filter(r => r.won).map(r => r.twoBombsMs).sort((a, b) => a - b);
  return {
    results,
    worstTwoMs: two.length ? two[two.length - 1] : 0,
    wins: results.filter(r => r.won).length,
    worstMs: times.length ? times[times.length - 1] : 0,
    medianMs: times.length ? times[Math.floor(times.length / 2)] : 0,
  };
}
