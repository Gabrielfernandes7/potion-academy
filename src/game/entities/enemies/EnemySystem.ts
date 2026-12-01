// Enemies: frog, ghost and evil flower. They spawn at the start of the stage (and as crates break),
// walk in animated steps, die in explosions (except when immune) and hurt Roo.
// The pure rules (count, spawn tile, directions) live in game/entities/enemies/enemyRules.ts.
// Damage uses the sprite's visual position; gridX/gridY change when the step STARTS.
import Phaser from 'phaser';
import { CONFIG, ElementId, EMPTY, WALL, DIRS } from '../../../config';
import { damageTo } from '../damage';
import {
  CLOCK_PAUSE_MS, CLOCK_STEPS_BETWEEN_PAUSES, MOLE_BURROW_MS, MOLE_WALK_MS, OWL_AIM_MS, OWL_CYCLE_MS, RAT_ESCAPE_MS, RAT_FLEE_DISTANCE,
  SALAMANDER_HEAL, SLIME_MAX_TOTAL,
  canSpawnEnemyAt, countKind, enemyMoveOptions, moleSpot, nearestOf, patrolDir, splitHp, stalkDir, stealable, stepAway, stepToward,
} from './enemyRules';
import type { Enemy } from '../../types';
import { hitFx } from '../hitEffects';
import { deathPoof, hitFlash } from '../../fx/battleFx';
import type { MainScene } from '../../../scenes/MainScene';
import { ENEMY_TYPES, EnemyKind } from './defs';
import { PROFILES } from '../profiles';
import { fxPool } from '../../fx/particlePool';
import { EMBER_TICK_MS, PUDDLE_SLOW, emberDamage } from '../../forms';
import { random } from '../../rng';
import { weaknessBadge } from '../badge';
import { badgeKey } from '../../../textures/weaknessBadge';

// Where the weakness badge sits relative to the sprite center (top right corner).
const BADGE_DX = 14;
const BADGE_DY = -15;

// Each enemy's movement: vertical and horizontal hop of the step, and the idle sway (height and speed).
const MOTION: Record<EnemyKind, { hopV: number; hopH: number; bob: number; bobMs: number }> = {
  frog: { hopV: 7, hopH: 3, bob: 1.2, bobMs: 260 },
  ghost: { hopV: 0, hopH: 0, bob: 2.6, bobMs: 420 },
  flower: { hopV: 0, hopH: 0, bob: 0, bobMs: 500 },
  lantern: { hopV: 0, hopH: 0, bob: 2, bobMs: 220 }, // a chama oscila
  clock: { hopV: 2, hopH: 1.5, bob: 0.6, bobMs: 300 }, // passo pesado
  mole: { hopV: 3, hopH: 2, bob: 0.8, bobMs: 320 },
  owl: { hopV: 0, hopH: 0, bob: 3, bobMs: 360 }, // voa
  slime: { hopV: 4, hopH: 2, bob: 1.6, bobMs: 300 }, // escorre
  sentinel: { hopV: 1.5, hopH: 1, bob: 0.4, bobMs: 420 }, // marcha
  rat: { hopV: 3, hopH: 2, bob: 1, bobMs: 140 }, // corridinha
  salamander: { hopV: 1, hopH: 1, bob: 0.8, bobMs: 520 },
};

// The second idle frame of each new creature (what changes: the flame, the clock hands, the snout, the eyelid).
const ALT_FRAME: Partial<Record<EnemyKind, string>> = {
  lantern: 'enemy_lantern_1', clock: 'enemy_clock_1', mole: 'enemy_mole_1', owl: 'enemy_owl_1',
  ghost: 'enemy_ghost_1', slime: 'enemy_slime_1', sentinel: 'enemy_sentinel_1', rat: 'enemy_rat_1', salamander: 'enemy_salamander_1',
};

// What Roo "does" to each creature when hitting the right element: a notice that teaches the rule.
const KILL_TEXT: Partial<Record<EnemyKind, Partial<Record<ElementId, string>>>> = {
  lantern: { water: 'APAGADA' },
  clock: { water: 'ENFERRUJOU' },
  mole: { air: 'DESENTOCADA' },
  owl: { earth: 'DERRUBADA' },
  slime: { earth: 'PRESA' },
  sentinel: { fire: 'DERRETEU' },
  rat: { fire: 'ESPANTADO' },
  salamander: { water: 'SE APAGOU' },
};

export class EnemySystem {
  enemies: Enemy[] = [];
  private lashGfx!: Phaser.GameObjects.Graphics; // warnings of the evil flowers' lashes
  private lashDirty = false; // the warnings graphics got drawn this frame (see lg)
  private tickMs = 0; // clock of the idle frames (flame sway, owl blink...)

  constructor(private readonly scene: MainScene) {}

  // Layer of the lash warnings (created by the scene in create(), in the same order as before).
  createLashGfx(): void {
    this.lashGfx = this.scene.add.graphics().setDepth(4);
  }

  // The warnings graphics, marking that it has a drawing (so it is only cleared when needed).
  private lg(): Phaser.GameObjects.Graphics {
    this.lashDirty = true;
    return this.lashGfx;
  }

  clearLash(): void {
    this.lashGfx.clear();
  }

  spawnEnemies(): void {
    for (const rule of this.scene.def.enemies) {
      for (let i = 0; i < rule.start; i++) this.spawnEnemy(rule.kind);
    }
  }

  countEnemies(kind: EnemyKind): number {
    return countKind(this.enemies, kind);
  }

  spawnEnemy(kind: EnemyKind): void {
    const s = this.scene;
    const rule = s.def.enemies.find(r => r.kind === kind);
    if (!rule || this.countEnemies(kind) >= rule.max) return;
    for (let attempt = 0; attempt < 80; attempt++) {
      const x = Phaser.Math.Between(1, CONFIG.cols - 2);
      const y = Phaser.Math.Between(1, CONFIG.rows - 2);
      const ok = canSpawnEnemyAt(x, y, {
        tile: s.grid[y][x],
        door: { x: s.doorX, y: s.doorY },
        player: { x: s.player.gridX, y: s.player.gridY },
        enemyAt: this.enemies.some(e => e.gridX === x && e.gridY === y),
        bombAt: s.hasBomb(x, y),
      });
      if (!ok) continue;
      this.createEnemy(kind, x, y);
      return;
    }
  }

  // Creates the enemy on tile (x, y); `hp` is the spawn life (a slime that splits spawns with half).
  createEnemy(kind: EnemyKind, x: number, y: number, hp = PROFILES[kind].maxHp): Enemy {
    const s = this.scene;
    const def = ENEMY_TYPES[kind];
    const sprite = s.add.image(
      x * CONFIG.tile + CONFIG.tile / 2,
      y * CONFIG.tile + CONFIG.tile / 2,
      def.texture,
    ).setDepth(7).setScale(0.01);
    if (def.rooted) {
      // the flower sways rooted to the ground: the pivot is near the base
      sprite.setOrigin(0.5, 0.88);
      sprite.y += 0.38 * CONFIG.tile;
    }
    s.tweens.add({ targets: sprite, scale: 1, duration: 250, ease: 'Back.easeOut' });
    const enemy: Enemy = {
      kind, gridX: x, gridY: y, sprite, moveTimer: def.moveInterval, alive: true,
      moveT: def.stepMs, fromX: sprite.x, fromY: sprite.y, hopY: false, phase: random() * 1000,
      lashMs: CONFIG.flowerLashCycleMs * (0.5 + random() * 0.5), fxCooldown: 0, trapMs: 0,
      dir: Phaser.Utils.Array.GetRandom([{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]), steps: 0,
      actMs: def.behavior === 'dive' ? OWL_CYCLE_MS : MOLE_WALK_MS * (0.5 + random() * 0.5), state: 'walk', target: null,
      loot: null, used: false, noticed: false,
      chases: s.def.enemies.find(r => r.kind === kind)?.chase === true,
      hp, maxHp: PROFILES[kind].maxHp, bar: s.add.graphics().setDepth(12).setVisible(false),
      badge: null,
    };
    const weak = weaknessBadge(kind);
    if (weak) enemy.badge = s.add.image(sprite.x + BADGE_DX, sprite.y + BADGE_DY, badgeKey(weak)).setDepth(8);
    this.enemies.push(enemy);
    return enemy;
  }

  killEnemy(enemy: Enemy, element: ElementId = 'fire'): void {
    enemy.alive = false;
    if (enemy.loot) {
      // the rat dropped what it was carrying: the item goes back to the floor, where it fell
      const l = enemy.loot;
      this.scene.pickupSystem.spawnPickupSprite(enemy.gridX, enemy.gridY, l.type, l.prize, l.potion);
      this.scene.floatingText(enemy.gridX, enemy.gridY - 1, 'DEVOLVEU!', '#9be564', 11, 900);
      enemy.loot = null;
    }
    const label = KILL_TEXT[enemy.kind]?.[element];
    if (label) this.scene.floatingText(enemy.gridX, enemy.gridY - 1, label, '#bfe6ff', 11, 800);
    this.scene.tweens.killTweensOf(enemy.sprite);
    const px = enemy.sprite.x;
    const py = enemy.sprite.y;
    deathPoof(this.scene, enemy.sprite, element); // flattens and vanishes in smoke; the sprite is destroyed at the end
    enemy.bar.destroy();
    enemy.badge?.destroy();
    this.enemies = this.enemies.filter(e => e !== enemy);
    hitFx(this.scene, px, py, element);
    this.scene.cameras.main.shake(60, 0.003);
    this.scene.onEnemyKilled();
  }

  // An explosion reached the enemy: takes life according to the damage table (game/entities/damage.ts). Weakness
  // takes more, resistance less, immunity nothing (evil flower and water, ghost and earth).
  hitEnemy(enemy: Enemy, element: ElementId, fromRoo = false): void {
    if (enemy.fxCooldown > 0 || enemy.state === 'burrowed') return; // the explosion lasts 380 ms; underground, nothing reaches it
    enemy.fxCooldown = 700;
    const base = damageTo(PROFILES[enemy.kind], element);
    const damage = fromRoo ? this.scene.boostBlast(base, element) : base; // Fire Roo: a stronger fire potion
    if (damage === 0) {
      hitFx(this.scene, enemy.sprite.x, enemy.sprite.y - 6, element);
      this.scene.floatingText(enemy.gridX, enemy.gridY, 'IMUNE', '#c5e1a5');
      this.scene.tweens.add({ targets: enemy.sprite, alpha: 0.55, duration: 90, yoyo: true, repeat: 1 });
      return;
    }
    if (fromRoo) this.scene.forms.noteHit(element); // counts toward the lesson of that element's form (game/learning.ts)
    enemy.hp -= damage;
    if (enemy.hp <= 0) {
      this.killEnemy(enemy, element);
      return;
    }
    if (enemy.kind === 'slime' && element === 'fire') this.splitSlime(enemy); // fire splits the slime in two
    hitFx(this.scene, enemy.sprite.x, enemy.sprite.y - 6, element);
    this.scene.floatingText(enemy.gridX, enemy.gridY, `-${damage}`, '#ff80ab');
    hitFlash(this.scene, enemy.sprite);
    this.scene.tweens.add({ targets: enemy.sprite, alpha: 0.45, duration: 90, yoyo: true, repeat: 1 });
  }

  // Water Roo's soap bubble traps the enemy: it stays still and harmless until the bubble pops.
  trapEnemy(enemy: Enemy, ms: number): void {
    if (!enemy.alive || ms <= 0) return;
    enemy.trapMs = ms;
    this.scene.floatingText(enemy.gridX, enemy.gridY, 'PRESO!', '#7fd6ff');
    this.scene.play('bubble');
  }

  // Fire Roo ember burn: fire damage from the table, without the bonus, every so often.
  burnEnemy(enemy: Enemy): void {
    if (enemy.fxCooldown > 0 || !enemy.alive) return;
    enemy.fxCooldown = EMBER_TICK_MS;
    const damage = emberDamage(PROFILES[enemy.kind]);
    if (damage === 0) return;
    enemy.hp -= damage;
    if (enemy.hp <= 0) {
      this.killEnemy(enemy, 'fire');
      return;
    }
    hitFx(this.scene, enemy.sprite.x, enemy.sprite.y - 6, 'fire');
    this.scene.floatingText(enemy.gridX, enemy.gridY, `-${damage}`, '#ffa94d');
    hitFlash(this.scene, enemy.sprite);
    this.scene.tweens.add({ targets: enemy.sprite, alpha: 0.45, duration: 90, yoyo: true, repeat: 1 });
  }

  // Life bar over the wounded enemy (hidden while it is unharmed).
  drawBar(enemy: Enemy): void {
    const bar = enemy.bar;
    if (enemy.hp >= enemy.maxHp) { bar.setVisible(false); return; }
    const w = 24;
    const x = enemy.sprite.x - w / 2;
    const y = enemy.sprite.y - CONFIG.tile * (ENEMY_TYPES[enemy.kind].rooted ? 0.95 : 0.6);
    bar.setVisible(true).clear();
    bar.fillStyle(0x17110d, 0.9).fillRect(x - 1, y - 1, w + 2, 5);
    bar.fillStyle(0x66bb6a, 1).fillRect(x, y, Math.max(0, (w * enemy.hp) / enemy.maxHp), 3);
  }

  moveEnemy(enemy: Enemy): void {
    const s = this.scene;
    const def = ENEMY_TYPES[enemy.kind];
    if (def.behavior === 'patrol') {
      this.patrolStep(enemy);
      return;
    }
    if (def.behavior === 'thief') {
      this.ratStep(enemy);
      return;
    }
    const from = { x: enemy.gridX, y: enemy.gridY };
    const valid = enemyMoveOptions({
      from,
      passWalls: def.passWalls,
      door: { x: s.doorX, y: s.doorY },
      cols: CONFIG.cols,
      rows: CONFIG.rows,
      isFree: (x, y) => s.isFree(x, y),
      occupied: (x, y) => this.enemies.some(e => e !== enemy && e.alive && e.gridX === x && e.gridY === y),
    });
    if (valid.length === 0) return;
    if (def.behavior === 'stalk' && enemy.chases) {
      // short chase (stage 2 onward): if Roo is close, the step goes toward Roo; far away, a random stroll
      const me = s.playerTile();
      const chase = stalkDir(from, me, (x, y) => valid.some(([vx, vy]) => from.x + vx === x && from.y + vy === y));
      if (chase) {
        if (!enemy.noticed) s.floatingText(enemy.gridX, enemy.gridY - 1, '!', '#ffd54f', 14, 600); // o aviso: ele viu a Roo
        enemy.noticed = true;
        this.startStep(enemy, chase.x, chase.y);
        return;
      }
      enemy.noticed = false;
    }
    const [dx, dy] = Phaser.Utils.Array.GetRandom(valid);
    this.startStep(enemy, dx, dy);
  }

  // Starts the step (the animation in animateEnemy: slide, hop and sway, not a tween); the logical tile changes right away.
  private startStep(enemy: Enemy, dx: number, dy: number): void {
    enemy.fromX = enemy.sprite.x;
    enemy.fromY = enemy.sprite.y;
    enemy.hopY = dy !== 0;
    enemy.moveT = 0;
    enemy.gridX += dx;
    enemy.gridY += dy;
  }

  // A slime that takes fire and survives splits: the remaining life is shared with a new slime, on a free neighbouring tile.
  private splitSlime(enemy: Enemy): void {
    const s = this.scene;
    if (this.countEnemies('slime') >= SLIME_MAX_TOTAL) return;
    const split = splitHp(enemy.hp);
    if (!split) return;
    const me = s.playerTile();
    const spots = DIRS
      .map(([dx, dy]) => ({ x: enemy.gridX + dx, y: enemy.gridY + dy }))
      .filter(p => s.isFree(p.x, p.y) && !(p.x === s.doorX && p.y === s.doorY) && !(p.x === me.x && p.y === me.y)
        && !this.enemies.some(e => e.alive && e.gridX === p.x && e.gridY === p.y));
    if (spots.length === 0) return;
    const at = Phaser.Utils.Array.GetRandom(spots);
    enemy.hp = split.keep;
    const clone = this.createEnemy('slime', at.x, at.y, split.spawn);
    clone.fxCooldown = 700;
    s.floatingText(at.x, at.y - 1, 'SE DIVIDIU', '#cfe3f2', 11, 800);
  }

  // Barn rat: goes to the nearest item (except gems) and flees from Roo; with the item, it runs and vanishes through the wall.
  private ratStep(enemy: Enemy): void {
    const s = this.scene;
    const canEnter = (x: number, y: number): boolean => s.isFree(x, y) && !(x === s.doorX && y === s.doorY)
      && !this.enemies.some(e => e !== enemy && e.alive && e.gridX === x && e.gridY === y);
    const me = s.playerTile();
    const from = { x: enemy.gridX, y: enemy.gridY };
    const near = Math.abs(me.x - from.x) + Math.abs(me.y - from.y) <= RAT_FLEE_DISTANCE;
    let d: { x: number; y: number } | null = null;
    if (near || enemy.loot) d = stepAway(from, me, canEnter);
    if (!d && !enemy.loot) {
      const target = nearestOf(from, s.pickupSystem.pickups.filter(p => stealable(p.type)).map(p => ({ x: p.gridX, y: p.gridY })));
      if (target) d = stepToward(from, target, canEnter);
    }
    if (!d) {
      const options = DIRS.filter(([dx, dy]) => canEnter(from.x + dx, from.y + dy));
      if (options.length === 0) return;
      const [dx, dy] = Phaser.Utils.Array.GetRandom(options);
      d = { x: dx, y: dy };
    }
    enemy.fromX = enemy.sprite.x;
    enemy.fromY = enemy.sprite.y;
    enemy.hopY = d.y !== 0;
    enemy.moveT = 0;
    enemy.gridX += d.x;
    enemy.gridY += d.y;
    // reached an item it can carry: takes it
    if (!enemy.loot) {
      const p = s.pickupSystem.pickups.find(q => q.gridX === enemy.gridX && q.gridY === enemy.gridY && stealable(q.type));
      if (p) {
        enemy.loot = s.pickupSystem.removePickup(p);
        enemy.actMs = RAT_ESCAPE_MS;
        s.floatingText(enemy.gridX, enemy.gridY - 1, 'ROUBOU!', '#ff9e80', 12, 900);
      }
    }
  }

  // With the item, the rat vanishes through the wall after a while (Roo can still knock it down before that).
  private ratEscape(enemy: Enemy, delta: number): void {
    if (!enemy.loot) return;
    enemy.actMs -= delta;
    if (enemy.actMs > 0) return;
    this.scene.floatingText(enemy.gridX, enemy.gridY - 1, 'FUGIU', '#bfae8a', 11, 700);
    enemy.loot = null; // the item is lost with it
    this.killEnemy(enemy);
  }

  // Friendly salamander: warms Roo once per stage, when Roo comes close.
  private salamanderWarm(enemy: Enemy): void {
    const s = this.scene;
    if (enemy.used) return;
    const me = s.playerTile();
    if (Math.abs(me.x - enemy.gridX) + Math.abs(me.y - enemy.gridY) > 1) return;
    enemy.used = true;
    const heal = Math.min(SALAMANDER_HEAL, CONFIG.maxHp - s.player.hp);
    if (heal > 0) s.player.hp += heal;
    s.floatingText(enemy.gridX, enemy.gridY - 1, heal > 0 ? `QUENTINHO! +${heal}` : 'QUENTINHO!', '#ffd27a', 12, 1200);
    s.play('pickup');
    s.updateHud();
    s.tweens.add({ targets: enemy.sprite, scaleX: 1.2, scaleY: 0.85, duration: 140, yoyo: true, repeat: 2 });
    enemy.sprite.setAlpha(0.8);
  }

  // The enemy's frame now: two idle frames and, for some, a state frame (the clock winding up, the owl
  // aiming). The lantern also lights the floor around it with a glow.
  private applyFrame(enemy: Enemy): void {
    const def = ENEMY_TYPES[enemy.kind];
    let key = def.texture;
    const alt = ALT_FRAME[enemy.kind];
    if (alt) {
      const t = this.tickMs + enemy.phase;
      // the owl only blinks now and then; the others always alternate
      const flip = enemy.kind === 'owl' ? Math.floor(t / 300) % 9 === 0 : Math.floor(t / 380) % 2 === 1;
      if (flip) key = alt;
      // the lantern has three flame frames: straight, leaning to one side, straight, leaning to the other
      if (enemy.kind === 'lantern') key = [def.texture, alt, def.texture, 'enemy_lantern_2'][Math.floor(t / 230) % 4];
    }
    // the frog crouches for an instant before jumping: the player reads the jump and can get out of the way
    if (enemy.kind === 'frog' && enemy.trapMs === 0 && enemy.moveTimer > 0 && enemy.moveTimer < 230) key = 'enemy_crouch';
    if (enemy.kind === 'clock' && enemy.moveTimer > def.moveInterval) key = 'enemy_clock_pause'; // stops to wind up
    if (enemy.kind === 'owl' && enemy.state === 'aim') key = 'enemy_owl_aim';
    if (enemy.sprite.texture.key !== key) enemy.sprite.setTexture(key);
    if (enemy.kind === 'lantern' && enemy.sprite.visible) {
      const k = 0.5 + 0.5 * Math.sin((this.tickMs + enemy.phase) / 170);
      this.lg().fillStyle(0xffa94d, 0.07 + 0.05 * k).fillCircle(enemy.sprite.x, enemy.sprite.y, 30);
      this.lg().fillStyle(0xffd27a, 0.10 + 0.06 * k).fillCircle(enemy.sprite.x, enemy.sprite.y, 19);
    }
  }

  // Patrol: goes in a straight line; on hitting something, turns back (or turns). The copper clock stops for 2 s every lap.
  private patrolStep(enemy: Enemy): void {
    const s = this.scene;
    const canEnter = (x: number, y: number): boolean => s.isFree(x, y)
      && !(x === s.doorX && y === s.doorY)
      && !this.enemies.some(e => e !== enemy && e.alive && e.gridX === x && e.gridY === y);
    const d = patrolDir({ x: enemy.gridX, y: enemy.gridY }, enemy.dir, canEnter);
    if (!d) return;
    enemy.dir = d;
    enemy.fromX = enemy.sprite.x;
    enemy.fromY = enemy.sprite.y;
    enemy.hopY = d.y !== 0;
    enemy.moveT = 0;
    enemy.gridX += d.x;
    enemy.gridY += d.y;
    // the clock's step can be heard, but only up close (otherwise the stage turns into an endless tick-tock)
    if (enemy.kind === 'clock' && Math.abs(enemy.gridX - s.player.gridX) + Math.abs(enemy.gridY - s.player.gridY) <= 5) s.play('tick');
    if (enemy.kind === 'clock' && ++enemy.steps >= CLOCK_STEPS_BETWEEN_PAUSES) {
      enemy.steps = 0;
      enemy.actMs = CLOCK_PAUSE_MS; // marks the pause; update() applies it to the next step's interval
    }
  }

  // Mole: after walking for a while, it sinks and leaves a mound that warns where it will sprout (2 or 3 tiles from Roo).
  private updateMole(enemy: Enemy, delta: number): boolean {
    const s = this.scene;
    const T = CONFIG.tile;
    if (enemy.state === 'burrowed') {
      enemy.actMs -= delta;
      const t = enemy.target;
      if (t) {
        // the mound of earth where it will sprout (a shaking pixel checkerboard)
        const wob = Math.floor(enemy.actMs / 90) % 2;
        this.lg().fillStyle(0x5d4228, 0.9).fillRect(t.x * T + 9, t.y * T + 20 + wob, 22, 11);
        this.lg().fillStyle(0x8d6e43, 0.95).fillRect(t.x * T + 13, t.y * T + 16 + wob, 14, 8);
        this.lg().lineStyle(2, 0xf0e6c8, 0.9).strokeRect(t.x * T + 3, t.y * T + 3, T - 6, T - 6);
        // the trail: a mound that moves underground, from the tile where it sank to where it will sprout
        const p = 1 - Math.max(0, enemy.actMs) / MOLE_BURROW_MS;
        const ox = enemy.gridX * T + T / 2, oy = enemy.gridY * T + T / 2;
        const mx = ox + (t.x * T + T / 2 - ox) * p, my = oy + (t.y * T + T / 2 - oy) * p;
        this.lg().fillStyle(0x5d4228, 0.85).fillRect(Math.round(mx) - 7, Math.round(my) + 2, 14, 6);
        this.lg().fillStyle(0x8d6e43, 0.9).fillRect(Math.round(mx) - 4, Math.round(my) - 1, 8, 4);
      }
      if (enemy.actMs <= 0 && t) {
        enemy.gridX = t.x;
        enemy.gridY = t.y;
        enemy.fromX = enemy.sprite.x = t.x * T + T / 2;
        enemy.fromY = enemy.sprite.y = t.y * T + T / 2;
        enemy.sprite.setVisible(true);
        enemy.state = 'walk';
        enemy.target = null;
        enemy.actMs = MOLE_WALK_MS;
        this.thornFx(enemy.sprite.x, enemy.sprite.y);
        s.play('root');
      }
      return true; // underground: neither walks nor hurts
    }
    enemy.actMs -= delta;
    if (enemy.actMs > 0) return false;
    const me = s.playerTile();
    const spot = moleSpot(me, (x, y) => s.isFree(x, y) && !(x === s.doorX && y === s.doorY)
      && !this.enemies.some(e => e !== enemy && e.alive && e.gridX === x && e.gridY === y), CONFIG.cols, CONFIG.rows, random());
    if (!spot) {
      enemy.actMs = 1500; // no place to sprout right now: try again shortly
      return false;
    }
    enemy.state = 'burrowed';
    enemy.target = spot;
    enemy.actMs = MOLE_BURROW_MS;
    enemy.sprite.setVisible(false);
    enemy.bar.setVisible(false);
    this.thornFx(enemy.sprite.x, enemy.sprite.y);
    s.play('root');
    return true;
  }

  // Owl: every 6 s it marks Roo's tile with a shrinking circle; 1 s later, it dives. Whoever left the tile escapes.
  private updateOwl(enemy: Enemy, delta: number): void {
    const s = this.scene;
    const T = CONFIG.tile;
    enemy.actMs -= delta;
    if (enemy.state === 'walk') {
      if (enemy.actMs <= 0) {
        enemy.state = 'aim';
        enemy.target = s.playerTile();
        enemy.actMs = OWL_AIM_MS;
        s.play('hoot');
      }
      return;
    }
    const t = enemy.target;
    if (!t) { enemy.state = 'walk'; return; }
    const k = Math.max(0, enemy.actMs / OWL_AIM_MS); // 1 -> 0
    this.lg().lineStyle(2, 0xeef4f8, 0.95).strokeCircle(t.x * T + T / 2, t.y * T + T / 2, 8 + 12 * k);
    this.lg().fillStyle(0xc9d6df, 0.18 + 0.25 * (1 - k)).fillRect(t.x * T + 3, t.y * T + 3, T - 6, T - 6);
    // the owl's shadow grows on the floor: it comes from above
    this.lg().fillStyle(0x000000, 0.2 + 0.25 * (1 - k)).fillEllipse(t.x * T + T / 2, t.y * T + T / 2 + 8, 8 + 24 * (1 - k), 4 + 10 * (1 - k));
    if (enemy.actMs > 0) return;
    const me = s.playerTile();
    this.thornFx(t.x * T + T / 2, t.y * T + T / 2);
    if (me.x === t.x && me.y === t.y) s.damagePlayer(false, 'air');
    enemy.state = 'walk';
    enemy.target = null;
    enemy.actMs = OWL_CYCLE_MS;
  }

  // Step: slides to the new tile (frog: with a little hop; ghost: floating); standing still, it sways gently.
  // The ghost becomes half transparent while inside a wall or a crate.
  animateEnemy(enemy: Enemy, delta: number): void {
    const def = ENEMY_TYPES[enemy.kind];
    const m = MOTION[enemy.kind];
    const tx = enemy.gridX * CONFIG.tile + CONFIG.tile / 2;
    // the flower has its pivot near the base: the sprite sits a little below the tile center
    const ty = enemy.gridY * CONFIG.tile + CONFIG.tile / 2 + (def.rooted ? 0.38 * CONFIG.tile : 0);
    if (enemy.moveT < def.stepMs) {
      enemy.moveT = Math.min(def.stepMs, enemy.moveT + delta);
      const p = enemy.moveT / def.stepMs;
      const hop = Math.sin(p * Math.PI) * (enemy.hopY ? m.hopV : m.hopH);
      enemy.sprite.x = enemy.fromX + (tx - enemy.fromX) * p;
      enemy.sprite.y = enemy.fromY + (ty - enemy.fromY) * p - hop;
    } else {
      enemy.phase += delta;
      enemy.sprite.x = tx;
      enemy.sprite.y = ty + Math.sin(enemy.phase / m.bobMs) * m.bob;
    }
    if (def.passWalls) {
      const tile = this.scene.getTile(enemy.gridX, enemy.gridY);
      enemy.sprite.setAlpha(tile === EMPTY ? 0.92 : 0.45);
    }
    if (def.rooted) enemy.sprite.setAngle(Math.sin(enemy.phase / 380) * 4);
    this.syncBadge(enemy);
  }

  // The weakness badge follows the sprite (position, alpha and visibility: the mole disappears into the earth).
  private syncBadge(enemy: Enemy): void {
    const b = enemy.badge;
    if (!b) return;
    const sp = enemy.sprite;
    b.setPosition(sp.x + BADGE_DX * sp.scaleX, sp.y + BADGE_DY * sp.scaleY).setScale(sp.scaleX, sp.scaleY).setAlpha(sp.alpha);
    b.setVisible(sp.visible);
  }

  // Evil flower: every so often it warns on the floor and lashes the four tiles around it.
  updateFlower(enemy: Enemy, delta: number): void {
    const s = this.scene;
    enemy.lashMs -= delta;
    const around: Array<{ x: number; y: number }> = [];
    for (const [dx, dy] of DIRS) {
      const x = enemy.gridX + dx;
      const y = enemy.gridY + dy;
      const tile = s.getTile(x, y);
      if (tile !== null && tile !== WALL) around.push({ x, y });
    }
    if (enemy.lashMs > CONFIG.flowerWarnMs) return;
    const T = CONFIG.tile;
    if (enemy.lashMs > 0) {
      // warning: tiles fill with a pulsing pink
      const pulse = 0.25 + 0.2 * Math.sin(enemy.lashMs / 55);
      for (const c of around) {
        this.lg().fillStyle(0xd81b60, pulse);
        this.lg().fillRect(c.x * T + 2, c.y * T + 2, T - 4, T - 4);
        this.lg().lineStyle(2, 0xff80ab, 0.9);
        this.lg().strokeRect(c.x * T + 2, c.y * T + 2, T - 4, T - 4);
      }
      return;
    }
    // chicote
    const me = s.playerTile();
    for (const c of around) {
      this.thornFx(c.x * T + T / 2, c.y * T + T / 2);
      if (c.x === me.x && c.y === me.y) s.damagePlayer(false, 'earth');
    }
    s.tweens.add({ targets: enemy.sprite, scaleX: 1.25, scaleY: 0.85, duration: 90, yoyo: true });
    enemy.lashMs = CONFIG.flowerLashCycleMs;
  }

  // Thorns and leaves that fly when the flower lashes.
  thornFx(px: number, py: number): void {
    fxPool(this.scene).burst('thorn', 'menu_spark', {
      speed: { min: 40, max: 110 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 300, max: 520 },
      scale: { start: 1.8, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0x66bb6a, 0x2e7d32, 0xad1457],
    }, px, py, 6, 10);
  }

  update(delta: number): void {
    const s = this.scene;
    if (this.lashDirty) { this.lashGfx.clear(); this.lashDirty = false; } // only clears if the previous frame drew something
    this.tickMs += delta;
    for (const enemy of [...this.enemies]) {
      if (!enemy.alive) continue;
      const def = ENEMY_TYPES[enemy.kind];
      enemy.fxCooldown = Math.max(0, enemy.fxCooldown - delta);
      // residual flame also hits enemies
      const blast = s.bombSystem.explosions.find(e => e.x === enemy.gridX && e.y === enemy.gridY);
      if (blast) {
        this.hitEnemy(enemy, blast.element, blast.fromRoo);
        if (!enemy.alive) continue;
      }
      this.animateEnemy(enemy, delta);
      this.applyFrame(enemy);
      this.drawBar(enemy);
      if (enemy.trapMs > 0) {
        // trapped in the bubble: does not walk, hurt or lash; when it ends, the bubble pops
        enemy.trapMs = Math.max(0, enemy.trapMs - delta);
        if (enemy.trapMs === 0) s.forms.pop(enemy.sprite.x, enemy.sprite.y);
        continue;
      }
      if (def.rooted) {
        this.updateFlower(enemy, delta);
        continue;
      }
      if (def.behavior === 'friend') this.salamanderWarm(enemy);
      if (def.behavior === 'thief') {
        this.ratEscape(enemy, delta);
        if (!enemy.alive) continue;
      }
      if (def.behavior === 'burrow' && this.updateMole(enemy, delta)) continue;
      if (def.behavior === 'dive') this.updateOwl(enemy, delta);
      const dist = Phaser.Math.Distance.Between(
        enemy.sprite.x, enemy.sprite.y, s.playerSprite.x, s.playerSprite.y,
      );
      if (!def.harmless && dist < CONFIG.tile * 0.6) s.damagePlayer();
      // inside a Water Roo puddle, the enemy walks much slower
      enemy.moveTimer -= s.forms.inPuddle(enemy.gridX, enemy.gridY) ? delta * PUDDLE_SLOW : delta;
      if (enemy.moveTimer <= 0) {
        this.moveEnemy(enemy);
        const pause = enemy.kind === 'clock' && enemy.actMs === CLOCK_PAUSE_MS; // the clock stops every lap
        if (pause) enemy.actMs = 0;
        enemy.moveTimer = pause ? CLOCK_PAUSE_MS : def.moveInterval;
      }
    }
  }
}
