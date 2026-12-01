// Mandrake, sorceress of the garden: abilities and lines. The rest (life, phases, timers, warnings,
// damage and defeat) comes from BossBase. The pure rules live in mandrake.ts and are tested.
//
// She masters earth and water (earth does not hurt her; water heals her) and fears fire.
// Abilities (each shows a floor warning before it happens; see docs/03-mundo.md):
//   roots  : earth roots rise along the row (or column) you are on.
//   tide   : water rings expand from her, one after another; one band stays dry.
//   burrow : vanishes into the ground and resurfaces where you were, with an earth tremor. After
//            resurfacing she is EXPOSED for a while: takes extra damage. That is the time to attack.
//   shriek : (furious only) a scream that hits almost everything; green tiles are safe.
//   sprouts: (furious only) makes evil flowers sprout.
import { CONFIG, ElementId } from '../../../../config';
import type { MainScene } from '../../../../scenes/MainScene';
import { BossBase, center } from '../BossBase';
import { BossPhase, Tile, blastTiles } from '../common';
import { MandrakeLine, pickMandrakeLine } from './lines';
import {
  MANDRAKE_DAMAGE, MANDRAKE_HP, MANDRAKE_NAME, MandrakeSkill,
  lineTiles, mandrakeCooldown, pickMandrakeSkill, ringTiles, shriekPlan,
} from './rules';
import { random } from '../../../rng';

const GREEN = 0x9be564;
const EXPOSED_MS = 2400;
const MAX_SPROUTS = 3;

export class MandrakeController extends BossBase {
  readonly name = MANDRAKE_NAME;
  private lastSkill: MandrakeSkill | null = null;
  private exposedMs = 0;

  constructor(scene: MainScene) {
    super(scene, {
      prefix: 'mandrake',
      spawn: { x: CONFIG.cols - 2, y: 1 },
      maxHp: MANDRAKE_HP,
      moveIntervalMs: 1300,
      firstCastMs: 3000,
      furiousTint: GREEN,
    });
  }

  protected damageFor(element: ElementId): number {
    // exposed (after Burrow): +2 damage on any hit
    return MANDRAKE_DAMAGE[element] + (this.exposedMs > 0 ? 2 : 0);
  }

  protected cooldownFor(phase: BossPhase): number {
    return mandrakeCooldown(phase);
  }

  protected lineFor(kind: string): string {
    return pickMandrakeLine(kind as MandrakeLine);
  }

  protected onDefeated(): void {
    this.scene.onBossDefeated();
  }

  update(delta: number): void {
    if (this.exposedMs > 0) {
      this.exposedMs = Math.max(0, this.exposedMs - delta);
      if (this.exposedMs === 0) this.sprite.clearTint();
    }
    super.update(delta);
  }

  // ---------- habilidades ----------

  protected castNext(): void {
    const canSprout = this.scene.enemySystem.countEnemies('flower') < MAX_SPROUTS;
    const skill = pickMandrakeSkill(this.phase, this.lastSkill, canSprout);
    this.lastSkill = skill;
    this.state = 'casting';
    this.say(skill);
    switch (skill) {
      case 'roots': this.castRoots(); break;
      case 'tide': this.castTide(); break;
      case 'burrow': this.castBurrow(); break;
      case 'shriek': this.castShriek(); break;
      case 'sprouts': this.castSprouts(); break;
    }
  }

  private castRoots(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const target = this.targetTile();
    const horizontal = random() < 0.5;
    const tiles = lineTiles(target.x, target.y, horizontal, this.isOpen);
    // furious: roots in both directions, in a cross
    if (this.phase === 2) {
      for (const t of lineTiles(target.x, target.y, !horizontal, this.isOpen)) {
        if (!tiles.some(o => o.x === t.x && o.y === t.y)) tiles.push(t);
      }
    }
    const ms = 1300;
    this.telegraph(tiles, 'earth', target, ms);
    this.after(ms, () => { if (this.state !== 'defeated') this.explode(tiles, 'earth'); });
    this.after(ms - 200, () => this.endCast());
  }

  private castTide(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const center0 = { x: this.gridX, y: this.gridY };
    const gap = random() < 0.5 ? 'vertical' : 'horizontal';
    const rings = this.phase === 2 ? [2, 3, 4, 5] : [2, 3, 4];
    rings.forEach((d, i) => {
      const tiles = ringTiles(center0, d, this.isOpen, gap);
      const ms = 1100 + i * 480;
      this.telegraph(tiles, 'water', undefined, ms);
      this.after(ms, () => { if (this.state !== 'defeated') this.explode(tiles, 'water'); });
    });
    this.after(1100 + (rings.length - 1) * 480 + 200, () => this.endCast());
  }

  private castBurrow(): void {
    this.state = 'blinking';
    this.hidden = true;
    this.scene.play('door');
    this.burst(this.sprite.x, this.sprite.y - 10, 'menu_puff', [0x8d6e63, 0xffffff], 12, 60);
    this.scene.tweens.add({ targets: this.sprite, alpha: 0, duration: 300 });
    const target = this.targetTile();
    const tiles = blastTiles(target.x, target.y, 1, this.isOpen);
    const ms = 1500;
    this.telegraph(tiles, 'earth', target, ms);
    this.after(ms, () => {
      if (this.state === 'defeated') return;
      this.gridX = target.x;
      this.gridY = target.y;
      this.sprite.setPosition(center(target.x), center(target.y));
      this.burst(this.sprite.x, this.sprite.y - 10, 'menu_spark', [0x8d6e63, GREEN, 0xffffff], 16, 120);
      this.scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 250 });
      this.explode(tiles, 'earth');
      this.hidden = false;
      this.state = 'idle';
      // exposed: takes extra damage and takes a while to act again
      this.exposedMs = EXPOSED_MS;
      this.sprite.setTint(0xffe0a0);
      this.scene.floatingText(this.gridX, this.gridY - 1, 'EXPOSTA!', '#ffd54f');
      this.cooldownMs = EXPOSED_MS;
    });
  }

  private castShriek(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const player = this.targetTile();
    const open: Tile[] = [];
    for (let y = 1; y < CONFIG.rows - 1; y++) {
      for (let x = 1; x < CONFIG.cols - 1; x++) if (this.isOpen(x, y)) open.push({ x, y });
    }
    const { danger, safe } = shriekPlan(open, player, 3);
    const ms = 1900;
    this.telegraph(danger, 'air', undefined, ms);
    this.markTiles(safe, GREEN, ms);
    this.after(ms, () => {
      if (this.state === 'defeated') return;
      this.explode(danger, 'air');
    });
    this.after(ms + 200, () => this.endCast());
  }

  private castSprouts(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    this.burst(this.sprite.x, this.sprite.y - 10, 'menu_puff', [GREEN, 0xffffff], 12, 80);
    for (let i = 0; i < 2; i++) this.scene.enemySystem.spawnEnemy('flower');
    this.after(900, () => this.endCast());
  }
}
