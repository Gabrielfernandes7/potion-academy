// Mercury Chimera, boss of the Valley: abilities and lines. The rest (life, phases, timers, warnings,
// damage and defeat) comes from BossBase. The pure rules live in rules.ts and are tested.
//
// It is made of mercury (quicksilver): water runs off it (immune) and earth pins it (weakness).
// Abilities (each shows a floor warning before it happens; see docs/03-mundo.md):
//   spit  : spits a jet of silver in a straight line, through the tile you are on.
//   drops : silver drops fall one after the other; the first one on your tile.
//   slide : turns into a puddle (protected), flows and resurfaces near you, with a splash.
//   wave  : (furious only) a wave of mercury vapor (air) sweeps the field in bands; the green line stays dry.
import { CONFIG, ElementId } from '../../../../config';
import type { MainScene } from '../../../../scenes/MainScene';
import { BossBase, center } from '../BossBase';
import { BossPhase, Tile, blastTiles } from '../common';
import { rainTargets } from '../belladonna/rules';
import { ChimeraLine, pickChimeraLine } from './lines';
import {
  CHIMERA_DAMAGE, CHIMERA_HP, CHIMERA_NAME, ChimeraSkill,
  chimeraCooldown, pickChimeraSkill, slideDestination, spitTiles, waveBands, waveGapRow,
} from './rules';

const SILVER = 0xb0bec5;
const BLUE = 0x90caf9;
const DROP_STEP_MS = 230;
const WAVE_STEP_MS = 420;

export class ChimeraController extends BossBase {
  readonly name = CHIMERA_NAME;
  private lastSkill: ChimeraSkill | null = null;

  constructor(scene: MainScene) {
    super(scene, {
      prefix: 'chimera',
      spawn: { x: CONFIG.cols - 2, y: CONFIG.rows - 2 },
      maxHp: CHIMERA_HP,
      moveIntervalMs: 1000,
      firstCastMs: 2800,
      furiousTint: BLUE,
      furiousFlash: [60, 90, 140],
    });
  }

  protected damageFor(element: ElementId): number {
    return CHIMERA_DAMAGE[element];
  }

  protected cooldownFor(phase: BossPhase): number {
    return chimeraCooldown(phase);
  }

  protected lineFor(kind: string): string {
    return pickChimeraLine(kind as ChimeraLine);
  }

  protected onDefeated(): void {
    this.scene.onBossDefeated();
  }

  // Water runs off it: shows "ESCORRE" instead of "RESISTE".
  protected onResisted(_element: ElementId, _damage: number): void {
    this.scene.floatingText(this.gridX, this.gridY, 'ESCORRE', '#b0bec5');
  }

  // ---------- habilidades ----------

  protected castNext(): void {
    const skill = pickChimeraSkill(this.phase, this.lastSkill);
    this.lastSkill = skill;
    this.state = 'casting';
    this.say(skill);
    switch (skill) {
      case 'spit': this.castSpit(); break;
      case 'drops': this.castDrops(); break;
      case 'slide': this.castSlide(); break;
      case 'wave': this.castWave(); break;
    }
  }

  private castSpit(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const from = { x: this.gridX, y: this.gridY };
    const target = this.targetTile();
    const tiles = spitTiles(from, target, this.isOpen);
    // furious: a second jet, from the other side of the player, crossing the first
    if (this.phase === 2) {
      const cross = { x: target.x - (target.y - from.y), y: target.y + (target.x - from.x) };
      for (const t of spitTiles(target, cross, this.isOpen)) {
        if (!tiles.some(o => o.x === t.x && o.y === t.y)) tiles.push(t);
      }
    }
    if (tiles.length === 0) { this.endCast(); return; }
    const ms = CONFIG.bossTelegraphMs;
    this.telegraph(tiles, 'water', target, ms);
    this.after(ms, () => { if (this.state !== 'defeated') this.explode(tiles, 'water'); });
    this.after(ms - 200, () => this.endCast());
  }

  private castDrops(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const count = this.phase === 2 ? 5 : 3;
    const targets = rainTargets(this.targetTile(), count, this.isOpen);
    targets.forEach((t, i) => {
      const ms = CONFIG.bossTelegraphMs - 100 + i * DROP_STEP_MS;
      this.telegraph([t], 'water', t, ms);
      this.after(ms, () => { if (this.state !== 'defeated') this.explode([t], 'water'); });
    });
    this.after(CONFIG.bossTelegraphMs + (targets.length - 1) * DROP_STEP_MS, () => this.endCast());
  }

  private castSlide(): void {
    const player = this.targetTile();
    const dest = slideDestination(player, this.isOpen);
    if (!dest) { this.state = 'idle'; this.cooldownMs = 1000; return; }
    this.state = 'blinking';
    this.hidden = true;
    this.scene.play('door');
    this.burst(this.sprite.x, this.sprite.y - 10, 'menu_puff', [SILVER, 0xffffff], 12, 60);
    this.scene.tweens.add({ targets: this.sprite, alpha: 0, duration: 300 });
    const tiles = blastTiles(dest.x, dest.y, 1, this.isOpen);
    const ms = 1400;
    this.telegraph(tiles, 'water', dest, ms);
    this.after(ms, () => {
      if (this.state === 'defeated') return;
      this.gridX = dest.x;
      this.gridY = dest.y;
      this.sprite.setPosition(center(dest.x), center(dest.y));
      this.burst(this.sprite.x, this.sprite.y - 10, 'menu_spark', [SILVER, BLUE, 0xffffff], 16, 120);
      this.scene.tweens.add({ targets: this.sprite, alpha: 1, duration: 250 });
      this.explode(tiles, 'water');
      this.hidden = false;
      this.state = 'idle';
      this.cooldownMs = this.cooldownFor(this.phase);
    });
  }

  private castWave(): void {
    this.setPose('cast');
    this.scene.play('powerup');
    const player: Tile = this.targetTile();
    const gapY = waveGapRow(player, CONFIG.rows, this.isOpen);
    const fromLeft = this.sprite.x > (CONFIG.cols * CONFIG.tile) / 2; // sweeps from the side opposite to it
    const bands = waveBands(CONFIG.cols, CONFIG.rows, fromLeft, gapY, this.isOpen);
    const safe: Tile[] = [];
    for (let x = 1; x < CONFIG.cols - 1; x++) if (this.isOpen(x, gapY)) safe.push({ x, y: gapY });
    const first = 1300;
    this.markTiles(safe, 0x9be564, first + (bands.length - 1) * WAVE_STEP_MS);
    bands.forEach((band, i) => {
      const ms = first + i * WAVE_STEP_MS;
      // the wave is mercury vapor: air, not water (water ran off uselessly against those who resist it and healed the Mandrake)
      this.telegraph(band, 'air', undefined, ms);
      this.after(ms, () => { if (this.state !== 'defeated') this.explode(band, 'air'); });
    });
    this.after(first + (bands.length - 1) * WAVE_STEP_MS + 200, () => this.endCast());
  }
}
