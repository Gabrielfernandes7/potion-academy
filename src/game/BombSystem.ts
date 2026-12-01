// Bombs, explosions and push: the match's flask system.
// The scene (MainScene) holds the match state and calls this system; the reaction rules
// between potions live in game/chain.ts. See docs/ARCH.md.
import Phaser from 'phaser';
import { BLOCK, BOMB_TYPES, CONFIG, ELEMENTS, ElementId, WALL } from '../config';
import { chainOutcome } from './chain';
import { walkBlast } from './blast';
import { blastRadius, canPlace } from './upgrades';
import type { Bomb, Explosion } from './types';
import type { MainScene } from '../scenes/MainScene';
import { fxPool } from './fx/particlePool';
import { ObjectPool } from './fx/objectPool';

const SPARK_MS = 90; // interval between a potion's fuse sparks
const FLASH_MS = 420; // duration of the core and ring of each explosion tile
const WHITE_MS = 50; // the core is born white for an instant (the explosion's "crack") and only then takes its color
const SCORCH_MS = 1600; // the mark the potion leaves on the floor where it burst
// floor mark color: soot (fire), dark puddle (water), turned soil (earth), a cold halo (air)
const SCORCH_TINT: Record<ElementId, number> = { fire: 0x2b1a12, water: 0x1e3a4a, earth: 0x3e2f22, air: 0x4a4560 };

const EXPLOSION_FX: Record<ElementId, {
  texture: string; speed: { min: number; max: number }; angle: { min: number; max: number };
  gravity: number; life: { min: number; max: number }; size: number; count: number; extra: number[]; blend: string;
}> = {
  fire: { texture: 'menu_spark', speed: { min: 30, max: 90 }, angle: { min: -130, max: -50 }, gravity: -40, life: { min: 450, max: 900 }, size: 2, count: 7, extra: [0xffd54f], blend: 'ADD' },
  water: { texture: 'menu_bubble', speed: { min: 20, max: 80 }, angle: { min: 0, max: 360 }, gravity: 120, life: { min: 400, max: 800 }, size: 1.1, count: 8, extra: [0xffffff], blend: 'NORMAL' },
  earth: { texture: 'menu_spark', speed: { min: 30, max: 90 }, angle: { min: -150, max: -30 }, gravity: 260, life: { min: 400, max: 700 }, size: 1.6, count: 7, extra: [0x8d6e63, 0x6d4c41], blend: 'NORMAL' },
  air: { texture: 'menu_spark', speed: { min: 20, max: 70 }, angle: { min: 0, max: 360 }, gravity: -10, life: { min: 600, max: 1000 }, size: 1.8, count: 8, extra: [0xffffff, 0xe0d8ff], blend: 'ADD' },
};

export class BombSystem {
  bombs: Bomb[] = [];
  explosions: Explosion[] = [];

  // explosion images, reused (the core and ring of each tile hit)
  private readonly corePool = new ObjectPool(() => this.scene.add.image(0, 0, 'menu_puff').setBlendMode(Phaser.BlendModes.ADD).setDepth(8));
  private readonly ringPool = new ObjectPool(() => this.scene.add.image(0, 0, 'fx_ring').setDepth(9));
  // floor mark (between the floor and the walls), also reused
  private readonly scorchPool = new ObjectPool(() => this.scene.add.image(0, 0, 'menu_puff').setDepth(0.5));
  private scorches: Array<{ img: Phaser.GameObjects.Image; t: number }> = [];

  // explosions in progress (core and ring of each tile): they grow and fade over FLASH_MS
  private flashes: Array<{ core: Phaser.GameObjects.Image; ring: Phaser.GameObjects.Image; t: number; color: number }> = [];

  constructor(private readonly scene: MainScene) {}

  placeBomb(): void {
    if (!canPlace(this.scene.player.upgrades, this.scene.bombType, this.bombs.map(b => b.type))) return;
    if (this.scene.hasBomb(this.scene.player.gridX, this.scene.player.gridY)) return;
    this.scene.playPose('cast'); // a short gesture when dropping the potion
    const type = BOMB_TYPES[this.scene.bombType];
    const sprite = this.scene.add.image(
      this.scene.player.gridX * CONFIG.tile + CONFIG.tile / 2,
      this.scene.player.gridY * CONFIG.tile + CONFIG.tile / 2,
      'bomb_' + this.scene.bombType,
    ).setDepth(5).setScale(0.01);
    this.scene.tweens.add({ targets: sprite, scale: 1, duration: 150, ease: 'Back.easeOut' });
    // element glow + sparks on the fuse; the pulse speeds up near detonation (updateBombs)
    const el = ELEMENTS[type.element];
    const halo = this.scene.add.image(sprite.x, sprite.y, 'menu_puff').setTint(el.color)
      .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25).setScale(0.85).setDepth(4);
    this.bombs.push({
      gridX: this.scene.player.gridX, gridY: this.scene.player.gridY,
      type: this.scene.bombType, element: type.element, sprite, halo, sparkMs: 0,
      fuseMs: type.fuse, age: 0,
      timer: type.fuse, detonated: false,
    });
    this.scene.play('bomb');
    this.scene.updateHud();
  }

  detonateRemote(): void {
    for (const b of [...this.bombs]) {
      if (b.type === 'remote' && !b.detonated) this.detonate(b);
    }
  }

  detonate(bomb: Bomb): void {
    if (bomb.detonated) return;
    bomb.detonated = true;
    const type = BOMB_TYPES[bomb.type];
    const radius = blastRadius(this.scene.player.upgrades, bomb.type, type.radius);
    const tiles: Array<{ x: number; y: number }> = [];
    // Earth Roo's salt wall blocks the explosion like a wall (even the Earth Potion, which goes through crates, stops at it)
    const tileAt = (x: number, y: number): number | null => (this.scene.forms?.isSaltWall(x, y) ? WALL : this.scene.getTile(x, y));
    for (const t of walkBlast(bomb.gridX, bomb.gridY, radius, !!type.pierce, tileAt)) {
      if (!t.origin) {
        // reaction between potions: fire ignites, water puts out fire, earth is immune (see game/chain.ts)
        const chainBomb = this.bombs.find(b => b !== bomb && b.gridX === t.x && b.gridY === t.y && !b.detonated);
        if (chainBomb) {
          const outcome = chainOutcome(bomb.element, chainBomb.element);
          if (outcome === 'trigger') this.detonate(chainBomb);
          else if (outcome === 'neutralize') this.neutralizeBomb(chainBomb);
        }
      }
      tiles.push({ x: t.x, y: t.y });
      if (t.tile === BLOCK && !t.origin) {
        this.scene.removeBlock(t.x, t.y);
        this.scene.pickupSystem.spawnReward(t.x, t.y);
      }
    }
    this.applyBlast(tiles, bomb.element);
    this.scorch(bomb.sprite.x, bomb.sprite.y, bomb.element);
    this.scene.tweens.killTweensOf(bomb.sprite);
    bomb.sprite.destroy();
    bomb.halo.destroy();
    this.scene.play('explosion', bomb.element);
    this.scene.cameras.main.shake(70, 0.003);
  }

  // The effect of a Roo explosion on the tiles hit: boss, enemies, visuals and Fire Roo's embers
  // (fire ignites, water puts out). Used by potions and by the Blaze.
  private applyBlast(tiles: Array<{ x: number; y: number }>, elementId: ElementId): void {
    const element = ELEMENTS[elementId] ?? ELEMENTS.fire;
    this.scene.boss?.onExplosion(tiles, elementId);
    for (const t of tiles) {
      if (elementId === 'fire') this.scene.lightBrazier(t.x, t.y); // only fire lights a brazier
      for (const enemy of this.scene.enemySystem.enemies) {
        if (enemy.alive && enemy.gridX === t.x && enemy.gridY === t.y) this.scene.enemySystem.hitEnemy(enemy, elementId, true);
      }
      this.spawnExplosion(t.x, t.y, element.color, element.glow, elementId, false, true);
    }
    this.scene.onRooBlast(tiles, elementId);
  }

  /** Fire Roo's Blaze: a jet of fire on the tiles ahead. */
  flameBlast(tiles: Array<{ x: number; y: number }>): void {
    this.applyBlast(tiles, 'fire');
    this.scene.play('explosion', 'fire');
    this.scene.cameras.main.shake(60, 0.003);
  }

  /** Earth Roo's Root burst: earth cracking on the tiles around where it sprouted. */
  earthBlast(tiles: Array<{ x: number; y: number }>): void {
    this.applyBlast(tiles, 'earth');
    this.scene.play('explosion', 'earth');
  }

  neutralizeBomb(bomb: Bomb, label = 'APAGADA'): void {
    if (bomb.detonated) return;
    bomb.detonated = true;
    const { x, y } = bomb.sprite;
    this.scene.tweens.killTweensOf(bomb.sprite);
    bomb.sprite.destroy();
    bomb.halo.destroy();
    fxPool(this.scene).burst('steam', 'menu_puff', {
      speed: { min: 8, max: 30 },
      angle: { min: -120, max: -60 },
      lifespan: { min: 700, max: 1100 },
      scale: { start: 0.35, end: 1.1 },
      alpha: { start: 0.55, end: 0 },
      tint: [0xe3f2fd, 0xb0bec5, 0xffffff],
    }, x, y, 7, 10);
    this.scene.floatingText(Math.floor(x / CONFIG.tile), Math.floor(y / CONFIG.tile), label, '#a8e6f5');
    this.scene.play('fizzle');
  }

  updateBombs(delta: number): void {
    for (const bomb of this.bombs) {
      if (bomb.detonated) continue;
      bomb.age += delta;
      bomb.timer -= delta;
      // pulses faster and glows brighter as the fuse runs out (the ethereal one pulses slowly, always)
      const finite = isFinite(bomb.fuseMs);
      const closeness = finite ? 1 - Math.max(0, bomb.timer / bomb.fuseMs) : 0;
      const k = Math.sin((bomb.age / 1000) * (finite ? 5 + 16 * closeness : 3));
      if (bomb.age > 180) bomb.sprite.setScale(1 + 0.07 * k + 0.12 * closeness);
      bomb.halo.setPosition(bomb.sprite.x, bomb.sprite.y)
        .setAlpha(0.18 + 0.2 * (0.5 + 0.5 * k) + 0.25 * closeness);
      if (bomb.timer <= 0) { this.detonate(bomb); continue; }
      this.emitFuseSpark(bomb, delta);
    }
    const before = this.bombs.length;
    this.bombs = this.bombs.filter(b => !b.detonated);
    if (this.bombs.length !== before) this.scene.updateHud();
  }

  // Fuse spark every SPARK_MS. Comes from the particle pool (one emitter per element, shared by all
  // potions), instead of one emitter per potion (docs/21-desempenho.md).
  private emitFuseSpark(bomb: Bomb, delta: number): void {
    bomb.sparkMs -= delta;
    if (bomb.sparkMs > 0) return;
    bomb.sparkMs += SPARK_MS;
    const color = ELEMENTS[bomb.element].color;
    fxPool(this.scene).burst(`fuse:${bomb.element}`, 'menu_spark', {
      lifespan: 420,
      speed: { min: 10, max: 38 },
      angle: { min: -125, max: -55 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: 'ADD',
      tint: [0xffd54f, color],
    }, bomb.sprite.x, bomb.sprite.y - 15, 1, 6);
  }

  updateExplosions(delta: number): void {
    this.explosions = this.explosions.filter(e => (e.timer -= delta) > 0);
    // animates each tile's core and ring: scale 0.9 -> 1.9 (core) and 1 -> 1.9 (ring), and the alpha to zero
    for (const f of this.flashes) {
      const wasWhite = f.t < WHITE_MS;
      f.t += delta;
      if (wasWhite && f.t >= WHITE_MS) f.core.setTint(f.color);
      const k = Math.min(1, f.t / FLASH_MS);
      const ease = 1 - (1 - k) * (1 - k); // slows down at the end, like the old tween
      f.core.setScale(0.9 + 1.0 * ease).setAlpha(0.95 * (1 - k));
      f.ring.setScale(1 + 0.9 * ease).setAlpha(0.9 * (1 - k));
    }
    if (this.flashes.some(f => f.t >= FLASH_MS)) {
      for (const f of this.flashes) if (f.t >= FLASH_MS) { this.corePool.release(f.core); this.ringPool.release(f.ring); }
      this.flashes = this.flashes.filter(f => f.t < FLASH_MS);
    }
    if (!this.scorches.length) return;
    for (const s of this.scorches) {
      s.t += delta;
      s.img.setAlpha(0.4 * Math.max(0, 1 - s.t / SCORCH_MS));
    }
    if (this.scorches.some(s => s.t >= SCORCH_MS)) {
      for (const s of this.scorches) if (s.t >= SCORCH_MS) this.scorchPool.release(s.img);
      this.scorches = this.scorches.filter(s => s.t < SCORCH_MS);
    }
  }

  // The dark mark the potion leaves where it burst, which slowly fades.
  private scorch(px: number, py: number, element: ElementId): void {
    const img = this.scorchPool.acquire().setPosition(px, py + 4).setTint(SCORCH_TINT[element]).setScale(0.75, 0.55).setAlpha(0.4);
    this.scorches.push({ img, t: 0 });
  }

  // `lite` skips the particles (for explosions on many tiles at once, like the Mandrake's Scream).
  spawnExplosion(x: number, y: number, color: number, glow: number, element: ElementId = 'fire', lite = false, fromRoo = false): void {
    const px = x * CONFIG.tile + CONFIG.tile / 2;
    const py = y * CONFIG.tile + CONFIG.tile / 2;
    // two images per tile (core and ring), taken from a pool and animated in update (no tweens: there were 2 per tile)
    const core = this.corePool.acquire().setPosition(px, py).setTint(0xffffff).setScale(0.9).setAlpha(0.95);
    const ring = this.ringPool.acquire().setPosition(px, py).setTint(glow).setScale(1).setAlpha(0.9);
    this.flashes.push({ core, ring, t: 0, color });
    if (!lite) this.explosionFx(px, py, color, glow, element);
    this.explosions.push({ x, y, timer: 380, key: `${x},${y}`, hitPlayer: false, element, fromRoo });
  }

  // Element particles: one emitter per element and color, shared (see fx/particlePool.ts).
  private explosionFx(px: number, py: number, color: number, glow: number, element: ElementId): void {
    const c = EXPLOSION_FX[element];
    fxPool(this.scene).burst(`blast:${element}:${color}`, c.texture, {
      speed: c.speed,
      angle: c.angle,
      gravityY: c.gravity,
      lifespan: c.life,
      scale: { start: c.size, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [color, glow, ...c.extra],
      blendMode: c.blend,
    }, px, py, c.count, 9);
  }

  // Per-frame update: advances the fuses and then the explosions.
  update(delta: number): void {
    this.updateBombs(delta);
    this.updateExplosions(delta);
  }
}
