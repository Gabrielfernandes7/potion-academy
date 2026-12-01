// Ouroboros, the serpent of the cycle at the top of the Observatory: abilities and lines. The rest (life, phases, timers, warnings,
// damage and defeat) comes from BossBase. The pure rules live in rules.ts and are tested.
//
// The weakness rotates (fire, earth, water, air) and a glow around it shows the current element. It wears that element:
// its strikes are of that element. Abilities (each shows a floor warning before it happens):
//   ring  : two rings that open from it, one after the other. Only the ring hurts: you can stay inside or outside.
//   bite  : a bite in a line, passing through the tile you are on.
//   cycle : (furious only) the cycle turns at once and almost the whole field is hit; the green tiles are safe.
import { CONFIG, ELEMENTS, ElementId } from '../../../../config';
import type { MainScene } from '../../../../scenes/MainScene';
import { BossBase } from '../BossBase';
import { BossPhase, Tile } from '../common';
import { dissolveTiles } from '../lion/rules';
import { shriekPlan } from '../mandrake/rules';
import { OuroborosLine, pickOuroborosLine } from './lines';
import {
  OUROBOROS_NAME, OUROBOROS_HP, OUROBOROS_DEVOUR_HEAL, OuroborosSkill, cycleMs, ouroborosCooldown, ouroborosDamage, pickOuroborosSkill, ringTiles, weakAt,
} from './rules';
import { random } from '../../../rng';

const TEAL = 0x3fa58f;

export class OuroborosController extends BossBase {
  readonly name = OUROBOROS_NAME;
  private lastSkill: OuroborosSkill | null = null;
  private cycleIndex = 0;
  private cycleLeftMs = cycleMs(1);
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: MainScene) {
    super(scene, {
      prefix: 'ouro',
      spawn: { x: CONFIG.cols - 2, y: CONFIG.rows - 2 },
      maxHp: OUROBOROS_HP,
      moveIntervalMs: 1200,
      firstCastMs: 3000,
      furiousTint: TEAL,
      furiousFlash: [40, 120, 110],
    });
    // the glow of the current element, behind the body
    this.glow = scene.add.image(this.sprite.x, this.sprite.y - 10, 'menu_puff')
      .setBlendMode(Phaser.BlendModes.ADD).setScale(1.9).setDepth(8).setAlpha(0.5);
    this.refreshGlow();
    scene.tweens.add({ targets: this.glow, alpha: 0.25, scale: 1.65, duration: 700, yoyo: true, repeat: -1 });
  }

  /** The element that hurts it now (and that it wears). */
  get weak(): ElementId {
    return weakAt(this.cycleIndex);
  }

  private refreshGlow(): void {
    this.glow.setTint(ELEMENTS[this.weak].color);
  }

  protected damageFor(element: ElementId): number {
    return ouroborosDamage(element, this.weak);
  }

  protected cooldownFor(phase: BossPhase): number {
    return ouroborosCooldown(phase);
  }

  protected lineFor(kind: string): string {
    return pickOuroborosLine(kind as OuroborosLine);
  }

  protected onDefeated(): void {
    this.scene.onBossDefeated();
  }

  protected onResisted(element: ElementId, damage: number): void {
    // the opposite in the cycle: it devours it and heals a little (choosing the wrong element has a cost)
    void element; void damage;
    this.scene.floatingText(this.gridX, this.gridY - 1, 'DEVORADO', '#b0bec5');
    this.heal(OUROBOROS_DEVOUR_HEAL);
  }

  protected defeat(): void {
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.destroy();
    super.defeat();
  }

  update(delta: number): void {
    if (this.state !== 'defeated') {
      this.glow.setPosition(this.sprite.x, this.sprite.y - 10);
      this.cycleLeftMs -= delta;
      if (this.cycleLeftMs <= 0) this.turn();
    }
    super.update(delta);
  }

  // The wheel turns: the weakness moves to the next element, with a clear notice.
  private turn(): void {
    this.cycleIndex++;
    this.cycleLeftMs = cycleMs(this.phase);
    this.refreshGlow();
    const el = ELEMENTS[this.weak];
    this.scene.floatingText(this.gridX, this.gridY - 1, `FRACO A ${el.name}`, '#' + el.glow.toString(16).padStart(6, '0'), 12, 1100);
    this.scene.play('powerup');
  }

  // ---------- habilidades ----------

  protected castNext(): void {
    const skill = pickOuroborosSkill(this.phase, this.lastSkill);
    this.lastSkill = skill;
    this.state = 'casting';
    this.say(skill);
    switch (skill) {
      case 'ring': this.castRing(); break;
      case 'bite': this.castBite(); break;
      case 'cycle': this.castCycle(); break;
    }
  }

  // Two rings that open from its tile, one after the other (radius 2 and radius 4). The element is the current one.
  private castRing(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const at: Tile = { x: this.gridX, y: this.gridY };
    const element = this.weak;
    const waves = [ringTiles(at, 2, this.isOpen), ringTiles(at, 4, this.isOpen)];
    const ms = CONFIG.bossTelegraphMs + 200;
    const gap = 650;
    waves.forEach((tiles, i) => {
      this.after(i * gap, () => { if (this.state !== 'defeated') this.telegraph(tiles, element, undefined, ms); });
      this.after(i * gap + ms, () => { if (this.state !== 'defeated') this.explode(tiles, element); });
    });
    this.after(gap + ms, () => this.endCast());
  }

  // A bite in a line (or, furious, in a cross) passing through the tile Roo is on.
  private castBite(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const target = this.targetTile();
    const element = this.weak;
    const tiles = dissolveTiles(target, random() < 0.5, this.phase === 2, this.isOpen);
    const ms = CONFIG.bossTelegraphMs + 100;
    this.telegraph(tiles, element, target, ms);
    this.after(ms, () => { if (this.state !== 'defeated') this.explode(tiles, element); });
    this.after(ms - 100, () => this.endCast());
  }

  // The Cycle: the element turns at once and almost the whole field is hit; the green tiles are safe.
  private castCycle(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    this.turn();
    const element = this.weak;
    const target = this.targetTile();
    const open: Tile[] = [];
    for (let y = 1; y < CONFIG.rows - 1; y++) {
      for (let x = 1; x < CONFIG.cols - 1; x++) if (this.isOpen(x, y)) open.push({ x, y });
    }
    const { danger, safe } = shriekPlan(open, target, 3);
    const ms = 1900;
    this.telegraph(danger, element, undefined, ms);
    this.markTiles(safe, 0x9be564, ms);
    this.after(ms, () => { if (this.state !== 'defeated') this.explode(danger, element); });
    this.after(ms + 200, () => this.endCast());
  }
}
