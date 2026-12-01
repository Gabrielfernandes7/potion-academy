// Simulates the starting enemies along the bot path (issue #17): how many touches, how much damage and how long Roo
// spends within reach of an enemy, if Roo follows the plan WITHOUT fleeing. Uses the same pure rules as the game (enemyRules.ts,
// damage.ts, roo.ts), and the game tick is 50 ms. It is not an escape AI: the bot follows the plan, and the number shows
// the pressure of the plan, not what a careful player would avoid. It models only the starting enemies (`start`); those
// spawning with the crates (`every`) are left out, so the pressure here is a floor.
// Approximations: mole, owl, rat and salamander move like the random wander (they do not burrow, dive
// or steal); clock, lantern and sentinel patrol. Chasing: `chase: false` treats the frog as before.
import { BOMB_TYPES, CONFIG, EMPTY } from '../../src/config';
import { damageTo } from '../../src/game/entities/damage';
import { damageToRoo } from '../../src/game/entities/roo';
import { ENEMY_TYPES } from '../../src/game/entities/enemies/defs';
import { enemyMoveOptions, patrolDir, STALK_NOTICE_DISTANCE, stalkDir } from '../../src/game/entities/enemies/enemyRules';
import { PROFILES } from '../../src/game/entities/profiles';
import { mulberry32 } from '../../src/game/rng';
import { playStage, type BotResult, type Pt, type SimEnemy } from './playthroughBot';
import type { StageDef } from '../../src/game/stages/types';

export const TICK_MS = 50;
const KEY = (x: number, y: number): string => `${x},${y}`;

export interface ThreatResult {
  hits: number; // touches taken (contact or explosion, respecting the 1.5 s protection)
  damage: number; // hit points lost
  minHp: number; // the lowest life Roo reached
  dead: boolean; // life reached zero at some point in the plan
  contactMs: number; // time sharing the tile with an enemy that hurts
  closeMs: number; // time with an enemy within 2 tiles (the threat zone)
  kills: number; // enemies killed by the bot own explosion
  selfBurn: number; // times Roo own explosion reached Roo
  spawned: number; // starting enemies on this grid
}

/** Simulates the starting enemies along the path of one bot match. */
export function simulateThreats(run: BotResult, seed: number, opts: { chase: boolean }): ThreatResult {
  const { cols, rows } = CONFIG;
  const grid = run.grid.map(row => [...row]);
  const roll = mulberry32(seed ^ 0x5eed);
  const enemies: SimEnemy[] = run.start.map(e => ({ ...e }));
  const spawned = enemies.length;
  const roo = { hp: PROFILES.roo.maxHp, invuln: 0, hits: 0, damage: 0, minHp: PROFILES.roo.maxHp, dead: false };
  let contactMs = 0, closeMs = 0, kills = 0, selfBurn = 0;
  const hurt = (amount: number): void => {
    if (roo.invuln > 0) return;
    roo.hp -= amount; roo.hits++; roo.damage += amount; roo.invuln = CONFIG.invulnTime;
    roo.minHp = Math.min(roo.minHp, roo.hp);
    if (roo.hp <= 0) roo.dead = true;
  };
  // the same rule as the game: Roo takes the base contact damage (4), and the rat and the salamander do not hurt
  const contactDamage = damageToRoo();
  const harmful = (e: SimEnemy): boolean => !ENEMY_TYPES[e.kind].harmless;
  const isBlocked = (x: number, y: number): boolean => grid[y][x] !== EMPTY;

  const booms = [...run.booms];
  let bi = 0;
  let ti = 0;
  const end = run.timeMs;
  for (let t = 0; t <= end; t += TICK_MS) {
    while (ti + 1 < run.trail.length && run.trail[ti + 1].t <= t) ti++;
    const me = { x: run.trail[ti].x, y: run.trail[ti].y };
    roo.invuln = Math.max(0, roo.invuln - TICK_MS);

    // bot explosions that reached this instant
    while (bi < booms.length && booms[bi].t <= t) {
      const b = booms[bi++];
      const cross = new Set(b.cells.map(c => KEY(c.x, c.y)));
      // the own explosion: the damage of Roo element (fire, Roo weakness: 6)
      if (cross.has(KEY(me.x, me.y))) { selfBurn++; hurt(damageToRoo(BOMB_TYPES.normal.element)); }
      for (const e of enemies) {
        if (!e.alive || !cross.has(KEY(e.x, e.y))) continue;
        const dmg = damageTo(PROFILES[e.kind], BOMB_TYPES.normal.element);
        if (dmg === 0) continue;
        e.hp -= dmg;
        if (e.hp <= 0) { e.alive = false; kills++; }
      }
      for (const h of b.hits) grid[h.y][h.x] = EMPTY;
    }

    // contact: Roo shares the tile with an enemy that hurts
    let touching = false;
    for (const e of enemies) {
      if (!e.alive || !harmful(e) || e.x !== me.x || e.y !== me.y) continue;
      touching = true;
      hurt(contactDamage);
    }
    if (touching) contactMs += TICK_MS;
    if (enemies.some(e => e.alive && harmful(e) && Math.abs(e.x - me.x) + Math.abs(e.y - me.y) <= STALK_NOTICE_DISTANCE)) closeMs += TICK_MS;

    // movement: each enemy takes the next step at its interval
    for (const e of enemies) {
      if (!e.alive) continue;
      const def2 = ENEMY_TYPES[e.kind];
      if (!Number.isFinite(def2.moveInterval) || def2.rooted) continue;
      e.timer -= TICK_MS;
      if (e.timer > 0) continue;
      e.timer = def2.moveInterval;
      const valid = enemyMoveOptions({
        from: { x: e.x, y: e.y }, passWalls: def2.passWalls, door: run.door, cols, rows,
        isFree: (x, y) => !isBlocked(x, y),
        occupied: (x, y) => enemies.some(o => o !== e && o.alive && o.x === x && o.y === y),
      });
      if (valid.length === 0) continue;
      const canEnter = (x: number, y: number): boolean => valid.some(([vx, vy]) => e.x + vx === x && e.y + vy === y);
      // the frog only chases if the stage rule says so (and if the test asked for chasing); otherwise it wanders at random
      const chasing = def2.behavior === 'stalk' && e.chases && opts.chase;
      const behavior = def2.behavior === 'stalk' && !chasing ? 'wander' : def2.behavior;
      let step: Pt | null = null;
      if (behavior === 'stalk') step = stalkDir({ x: e.x, y: e.y }, me, canEnter);
      if (behavior === 'patrol') {
        const d = patrolDir({ x: e.x, y: e.y }, e.dir, canEnter);
        if (d) { e.dir = d; step = d; }
      }
      if (!step && behavior !== 'patrol') {
        const [vx, vy] = valid[Math.floor(roll() * valid.length)];
        step = { x: vx, y: vy };
      }
      if (step) { e.x += step.x; e.y += step.y; }
    }
  }
  return {
    hits: roo.hits, damage: roo.damage, minHp: roo.minHp, dead: roo.dead, contactMs, closeMs, kills, selfBurn, spawned,
  };
}

// ---------- per-stage summary (used by the balance tests and the `npm run bot:report` report) ----------

export interface StageThreat {
  name: string;
  seeds: number;
  wins: number; // seeds in which the bot reached the door
  timeMedianMs: number; // median time with one potion at a time
  timeWorstTwoMs: number; // worst time with two flasks (the case the test requires within the stage time)
  timeLimitMs: number; // stage time
  hitsOff: number; // average touches, without chasing (the frog wanders at random)
  hitsOn: number; // average touches, with the chasing the stage rule asks for
  damageOn: number; // average damage with chasing (out of Roo 24 points)
  closeMsOn: number; // average time within reach of an enemy (2 tiles), with chasing
  deathRateOn: number; // fraction of seeds in which the no-escape plan would bring life to zero
  chasers: number; // chasing frogs per match (average)
}

const median = (xs: number[]): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Runs the bot and the enemy simulation on each seed and summarizes the pressure of a stage. */
export function stageThreat(def: StageDef, seeds: number[]): StageThreat {
  const runs = seeds.map(seed => ({ seed, run: playStage(def, seed) }));
  const won = runs.filter(r => r.run.won);
  const on = runs.map(r => simulateThreats(r.run, r.seed, { chase: true }));
  const off = runs.map(r => simulateThreats(r.run, r.seed, { chase: false }));
  return {
    name: def.name,
    seeds: seeds.length,
    wins: won.length,
    timeMedianMs: median(won.map(r => r.run.timeMs)),
    timeWorstTwoMs: Math.max(0, ...won.map(r => r.run.twoBombsMs)),
    timeLimitMs: def.time,
    hitsOff: mean(off.map(t => t.hits)),
    hitsOn: mean(on.map(t => t.hits)),
    damageOn: mean(on.map(t => t.damage)),
    closeMsOn: mean(on.map(t => t.closeMs)),
    deathRateOn: mean(on.map(t => (t.dead ? 1 : 0))),
    chasers: mean(runs.map(r => r.run.start.filter(e => e.chases).length)),
  };
}
