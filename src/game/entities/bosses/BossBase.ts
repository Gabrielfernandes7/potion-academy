// Base class of the bosses (Belladonna, Mandrake...). Holds what every boss has in common:
// life, phases, timers that pause with the game, floor warnings, explosions, damage, fury and defeat.
// Each boss only defines what makes it unique: name, damage table, abilities, lines and sprites.
//
// All timers use the game's `delta` (not browser timers), so the boss pauses together
// with the match (pause, help window). Pure rules (rolls, areas) live in each boss's own
// files and are tested (boss.ts, mandrake.ts).
import Phaser from 'phaser';
import { CONFIG, DIRS, ELEMENTS, EMPTY, ElementId } from '../../../config';
import { rooOriginY } from '../../../textures/rooGeometry';
import { readTheme } from '../../../ui/theme';
import type { MainScene } from '../../../scenes/MainScene';
import { BossPhase, Tile, phaseFor } from './common';
import { fxPool } from '../../fx/particlePool';
import { hitFlash } from '../../fx/battleFx';

const WINDUP_MS = 260; // body wind-up time before each strike

export type { BossPhase, Tile };
export type BossPose = 'idle' | 'cast' | 'hurt' | 'talk' | 'defeat';
export type BossState = 'idle' | 'casting' | 'blinking' | 'stunned' | 'defeated';
export interface BossHudView { hp: number; maxHp: number; name: string }

interface Timer { ms: number; fn: () => void }

export const TILE = CONFIG.tile;
export const center = (n: number): number => n * TILE + TILE / 2;

export interface BossSetup {
  prefix: string;      // texture prefix: `${prefix}_idle_0`, `_idle_1`, `_talk_0/1`, `_cast`, `_hurt`, `_defeat`
  spawn: Tile;         // tile where it spawns
  maxHp: number;
  moveIntervalMs: number;
  firstCastMs: number;
  furiousTint: number; // phase 2 aura color
  furiousFlash?: [number, number, number]; // fury flash color (RGB); default: green
}

export abstract class BossBase {
  abstract readonly name: string;

  gridX: number;
  gridY: number;
  hp: number;
  readonly maxHp: number;
  phase: BossPhase = 1;
  state: BossState = 'idle';
  readonly sprite: Phaser.GameObjects.Sprite;

  /** In the Arena duel (game/duel.ts): the opposing boss. Attacks aim at it, not at Roo. */
  foe: BossBase | null = null;

  protected hidden = false;
  protected moveMs: number;
  protected cooldownMs: number;
  protected invulnMs = 0;
  protected timers: Timer[] = [];
  protected telegraphs = new Set<Phaser.GameObjects.GameObject>();
  protected aura: Phaser.GameObjects.Image | null = null;
  private windupMs = 0; // >0: the body winds up before the strike
  private poseToken = 0; // invalidates scheduled frame swaps when a new pose arrives
  private bubble: Phaser.GameObjects.Text | null = null;

  protected constructor(protected readonly scene: MainScene, protected readonly setup: BossSetup) {
    this.gridX = setup.spawn.x;
    this.gridY = setup.spawn.y;
    this.hp = setup.maxHp;
    this.maxHp = setup.maxHp;
    this.moveMs = setup.moveIntervalMs;
    this.cooldownMs = setup.firstCastMs;
    const p = setup.prefix;
    if (!scene.anims.exists(`${p}_idle`)) {
      // all `${p}_idle_N` frames that exist (most have 2; the Mandrake has 6); the cycle always lasts 1 s
      const idle: Array<{ key: string }> = [];
      while (scene.textures.exists(`${p}_idle_${idle.length}`)) idle.push({ key: `${p}_idle_${idle.length}` });
      scene.anims.create({ key: `${p}_idle`, frames: idle, frameRate: idle.length, repeat: -1 });
    }
    // walk frames (optional): `${p}_walk_N`
    if (!scene.anims.exists(`${p}_walk`) && scene.textures.exists(`${p}_walk_0`)) {
      const walk: Array<{ key: string }> = [];
      while (scene.textures.exists(`${p}_walk_${walk.length}`)) walk.push({ key: `${p}_walk_${walk.length}` });
      scene.anims.create({ key: `${p}_walk`, frames: walk, frameRate: walk.length * 2, repeat: -1 });
    }
    if (!scene.anims.exists(`${p}_talk`)) {
      scene.anims.create({ key: `${p}_talk`, frames: [{ key: `${p}_talk_0` }, { key: `${p}_talk_1` }], frameRate: 6, repeat: -1 });
    }
    this.sprite = scene.add.sprite(center(this.gridX), center(this.gridY), `${p}_idle_0`)
      .setOrigin(0.5, rooOriginY(TILE)).setDepth(9).setScale(0.01);
    this.sprite.anims.play(`${p}_idle`);
    scene.tweens.add({ targets: this.sprite, scale: 1.12, duration: 500, ease: 'Back.easeOut' });
  }

  // ---------- what each boss defines ----------

  /** Damage of an explosion of the element. Zero = resists; negative = the explosion heals it. */
  protected abstract damageFor(element: ElementId): number;
  /** Intervalo entre habilidades, conforme a fase. */
  protected abstract cooldownFor(phase: BossPhase): number;
  /** Picks and starts the next ability (must set `state = 'casting'` and finish with `endCast()`). */
  protected abstract castNext(): void;
  /** A short line of a kind of speech (caption over the boss). */
  protected abstract lineFor(kind: string): string;
  /** Called when the boss is defeated, after the defeat pose. */
  protected abstract onDefeated(): void;
  /** Explosion of an element it resists (zero damage) or that heals it. Default: just a notice. */
  protected onResisted(_element: ElementId, damage: number): void {
    this.scene.floatingText(this.gridX, this.gridY, damage < 0 ? `+${-damage}` : 'RESISTE', '#b0bec5');
  }

  // ---------- interface with the scene ----------

  hudView(): BossHudView {
    return { hp: Math.max(0, this.hp), maxHp: this.maxHp, name: this.name };
  }

  get defeated(): boolean {
    return this.state === 'defeated';
  }

  /** The tile that attacks and steps aim at: Roo (default) or the opposing boss (duel). */
  protected targetTile(): Tile {
    return this.foe ? { x: this.foe.gridX, y: this.foe.gridY } : this.scene.playerTile();
  }

  /** Changes the boss's tile (the duel puts each one in a corner). */
  placeAt(x: number, y: number): void {
    this.gridX = x;
    this.gridY = y;
    this.sprite.setPosition(center(x), center(y));
  }

  // Called on every player potion explosion, with the tiles hit.
  onExplosion(tiles: Tile[], element: ElementId = 'fire'): void {
    if (this.hidden || this.invulnMs > 0 || this.state === 'defeated') return;
    if (!tiles.some(t => t.x === this.gridX && t.y === this.gridY)) return;
    const base = this.damageFor(element);
    const damage = base > 0 ? this.scene.boostBlast(base, element) : base; // Fire Roo: a stronger fire potion
    if (damage <= 0) {
      this.onResisted(element, damage);
      this.invulnMs = 500; // avoids repeating the notice on every frame of the same explosion
      return;
    }
    this.hit(damage);
  }

  update(delta: number): void {
    this.tickTimers(delta);
    if (this.state === 'defeated') return;
    this.invulnMs = Math.max(0, this.invulnMs - delta);
    if (this.aura) this.aura.setPosition(this.sprite.x, this.sprite.y - 12);

    // touching the player also hurts (like the other enemies); in the duel there is no player
    if (!this.hidden && !this.foe) {
      const d = Phaser.Math.Distance.Between(
        this.sprite.x, this.sprite.y, this.scene.playerSprite.x, this.scene.playerSprite.y,
      );
      if (d < TILE * 0.6) this.scene.damagePlayer();
    }

    if (this.state !== 'idle') return;
    // the body winds up for an instant before the strike (crouches and gathers), and only then does the ability start: the player reads the
    // attack on the boss itself, besides the floor warning. All strikes are delayed by the same time, so the rhythm does not change.
    if (this.windupMs > 0) {
      this.windupMs -= delta;
      if (this.windupMs <= WINDUP_MS / 2) this.windupFrame(1);
      if (this.windupMs <= 0) { this.windupMs = 0; this.castNext(); }
      return;
    }
    this.moveMs -= delta;
    if (this.moveMs <= 0) {
      this.move();
      this.moveMs = this.setup.moveIntervalMs;
    }
    this.cooldownMs -= delta;
    if (this.cooldownMs <= 0) {
      if (this.scene.textures.exists(`${this.setup.prefix}_windup_0`)) { this.windupMs = WINDUP_MS; this.windupFrame(0); }
      else this.castNext();
    }
  }

  private windupFrame(n: 0 | 1): void {
    this.poseToken++;
    this.sprite.anims.stop();
    this.sprite.setTexture(`${this.setup.prefix}_windup_${n}`);
  }

  // ---------- tempo e utilidades ----------

  protected after(ms: number, fn: () => void): void {
    this.timers.push({ ms, fn });
  }

  private tickTimers(delta: number): void {
    for (const t of [...this.timers]) {
      t.ms -= delta;
      if (t.ms <= 0) {
        this.timers = this.timers.filter(x => x !== t);
        t.fn();
      }
    }
  }

  // Short caption over the boss. Only one at a time; it fades on its own and interrupts nothing.
  protected say(kind: string): void {
    this.bubble?.destroy();
    const theme = readTheme();
    const t = this.scene.add.text(this.sprite.x, this.sprite.y - 46, this.lineFor(kind), {
      fontFamily: theme.fontBody, fontSize: '11px', color: '#f1e9d8', fontStyle: 'bold',
      backgroundColor: '#17110d', padding: { x: 4, y: 2 },
    }).setOrigin(0.5).setDepth(21);
    this.bubble = t;
    if (this.state === 'idle') {
      this.setPose('talk');
      this.after(1300, () => { if (this.state === 'idle') this.setPose('idle'); });
    }
    this.scene.tweens.add({
      targets: t, alpha: 0, delay: 1300, duration: 400,
      onComplete: () => { if (this.bubble === t) this.bubble = null; t.destroy(); },
    });
  }

  protected setPose(pose: BossPose): void {
    const p = this.setup.prefix;
    const token = ++this.poseToken;
    if (pose === 'idle' || pose === 'talk') {
      this.sprite.anims.play(pose === 'idle' ? `${p}_idle` : `${p}_talk`, true);
      return;
    }
    this.sprite.anims.stop();
    // defeated, the boss collapses in two frames before the final pose (no humiliation: kneeling, then sitting)
    if (pose === 'defeat' && this.scene.textures.exists(`${p}_fall_0`)) {
      this.sprite.setTexture(`${p}_fall_0`);
      this.after(220, () => { if (this.poseToken === token) this.sprite.setTexture(`${p}_fall_1`); });
      this.after(440, () => { if (this.poseToken === token) this.sprite.setTexture(`${p}_defeat`); });
      return;
    }
    this.sprite.setTexture(`${p}_${pose}`);
  }

  protected burst(x: number, y: number, texture: string, tint: number[], count: number, speed = 90): void {
    fxPool(this.scene).burst(`boss:${texture}:${tint.join('-')}:${speed}`, texture, {
      speed: { min: 20, max: speed },
      lifespan: { min: 350, max: 800 },
      scale: { start: 1.5, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: 'ADD',
      tint,
    }, x, y, count, 14);
  }

  // tile open for a strike: empty floor and no Earth Roo salt wall (which blocks strikes, like a wall)
  protected isOpen = (x: number, y: number): boolean => this.scene.getTile(x, y) === EMPTY && !this.scene.forms?.isSaltWall(x, y);

  // ---------- movimento ----------

  protected move(): void {
    const player = this.targetTile();
    const options: Array<readonly [number, number]> = [];
    for (const [dx, dy] of DIRS) {
      const nx = this.gridX + dx;
      const ny = this.gridY + dy;
      if (!this.scene.isFree(nx, ny)) continue;
      if (nx === player.x && ny === player.y) continue;
      options.push([dx, dy]);
    }
    if (options.length === 0) return;
    const [dx, dy] = Phaser.Utils.Array.GetRandom(options);
    this.gridX += dx;
    this.gridY += dy;
    this.scene.tweenSpriteTo(this.sprite, this.gridX, this.gridY, 520, 'Sine.easeInOut');
    // if the boss has walk frames, it really walks while sliding and goes back to breathing on arrival
    const walkKey = `${this.setup.prefix}_walk`;
    if (this.state === 'idle' && this.scene.anims.exists(walkKey)) {
      this.sprite.anims.play(walkKey, true);
      this.after(520, () => { if (this.state === 'idle') this.setPose('idle'); });
    }
  }

  // ---------- habilidades: ferramentas comuns ----------

  protected endCast(): void {
    if (this.state !== 'casting') return;
    this.state = 'idle';
    this.cooldownMs = this.cooldownFor(this.phase);
    // recovers after the strike: one breath frame, then back to breathing
    const p = this.setup.prefix;
    if (this.scene.textures.exists(`${p}_recover`)) {
      const token = ++this.poseToken;
      this.sprite.anims.stop();
      this.sprite.setTexture(`${p}_recover`);
      this.after(240, () => { if (this.poseToken === token && this.state === 'idle') this.setPose('idle'); });
    } else this.setPose('idle');
  }

  // Floor mark where the explosion will land: a square on each tile and, if there is a target, a shrinking ring.
  protected telegraph(tiles: Tile[], element: ElementId, target?: Tile, ms: number = CONFIG.bossTelegraphMs): void {
    const el = ELEMENTS[element];
    const marks: Phaser.GameObjects.GameObject[] = [];
    for (const t of tiles) {
      const sq = this.scene.add.rectangle(center(t.x), center(t.y), TILE - 6, TILE - 6, el.color, 0.2).setDepth(4);
      this.scene.tweens.add({ targets: sq, alpha: 0.42, duration: 220, yoyo: true, repeat: -1 });
      marks.push(sq);
    }
    if (target) {
      const ring = this.scene.add.circle(center(target.x), center(target.y), 17, el.color, 0)
        .setStrokeStyle(2, el.glow, 1).setDepth(4);
      this.scene.tweens.add({ targets: ring, scale: { from: 1.6, to: 0.7 }, duration: ms, ease: 'Linear' });
      marks.push(ring);
    }
    this.clearMarksAfter(marks, ms);
  }

  // Squares of any color (e.g. safe tiles, in green).
  protected markTiles(tiles: Tile[], color: number, ms: number): void {
    const marks: Phaser.GameObjects.GameObject[] = [];
    for (const t of tiles) {
      const sq = this.scene.add.rectangle(center(t.x), center(t.y), TILE - 6, TILE - 6, color, 0.3)
        .setStrokeStyle(2, color, 0.9).setDepth(5);
      this.scene.tweens.add({ targets: sq, alpha: 0.55, duration: 260, yoyo: true, repeat: -1 });
      marks.push(sq);
    }
    this.clearMarksAfter(marks, ms);
  }

  private clearMarksAfter(marks: Phaser.GameObjects.GameObject[], ms: number): void {
    for (const m of marks) this.telegraphs.add(m);
    this.after(ms, () => {
      for (const m of marks) {
        this.scene.tweens.killTweensOf(m);
        m.destroy();
        this.telegraphs.delete(m);
      }
    });
  }

  protected explode(tiles: Tile[], element: ElementId): void {
    const el = ELEMENTS[element];
    const lite = tiles.length > 24; // many tiles at once: no particles, to keep it light
    for (const t of tiles) this.scene.bombSystem.spawnExplosion(t.x, t.y, el.color, el.glow, element, lite);
    this.scene.play('explosion', element);
    this.scene.cameras.main.shake(80, 0.004);
    // duel: the explosion hurts the opponent if it is on one of the tiles (with its own damage table)
    const foe = this.foe;
    if (foe && !foe.defeated && tiles.some(t => t.x === foe.gridX && t.y === foe.gridY)) foe.onExplosion(tiles, element);
  }

  // ---------- damage, fury and defeat ----------

  protected hit(damage: number): void {
    this.hp = Math.max(0, this.hp - damage);
    this.invulnMs = CONFIG.bossHitInvuln;
    if (this.hp > 0) this.say('hurt');
    this.scene.floatingText(this.gridX, this.gridY, `-${damage}`, '#ff80ab');
    this.scene.play('pickup');
    this.burst(this.sprite.x, this.sprite.y - 10, 'menu_spark', [0xffd54f, 0xffffff, this.setup.furiousTint], 12, 100);
    hitFlash(this.scene, this.sprite, 90);
    this.scene.tweens.add({
      targets: this.sprite, alpha: 0.35, duration: 110, yoyo: true, repeat: 5,
      onComplete: () => { if (!this.hidden) this.sprite.setAlpha(1); },
    });
    if (this.hp <= 0) {
      this.defeat();
      return;
    }
    // a hit interrupts what the boss was doing (warnings already placed still explode)
    this.state = 'stunned';
    this.setPose('hurt');
    this.cooldownMs = Math.max(this.cooldownMs, 1600);
    this.after(900, () => {
      if (this.state !== 'stunned') return;
      this.state = 'idle';
      this.setPose('idle');
    });
    this.checkPhase();
    this.scene.updateHud();
  }

  protected heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.scene.floatingText(this.gridX, this.gridY, `+${amount}`, '#9be564');
    this.checkPhase();
    this.scene.updateHud();
  }

  // Healing can pull the boss out of fury; it only enters again on dropping below half.
  private checkPhase(): void {
    const next = phaseFor(this.hp, this.maxHp);
    if (next === this.phase) return;
    this.phase = next;
    this.sprite.anims.timeScale = next === 2 ? 1.7 : 1; // furious, it breathes faster
    if (next === 2) this.furious();
    else if (this.aura) { this.aura.destroy(); this.aura = null; }
  }

  protected furious(): void {
    this.say('furious');
    this.scene.floatingText(this.gridX, this.gridY - 1, 'FURIOSA!', '#9be564');
    const [fr, fg, fb] = this.setup.furiousFlash ?? [60, 140, 40];
    this.scene.cameras.main.flash(260, fr, fg, fb);
    this.aura = this.scene.add.image(this.sprite.x, this.sprite.y - 12, 'menu_puff')
      .setTint(this.setup.furiousTint).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5).setAlpha(0.45).setDepth(8);
    this.scene.tweens.add({ targets: this.aura, alpha: 0.2, scale: 1.3, duration: 500, yoyo: true, repeat: -1 });
  }

  protected defeat(): void {
    this.state = 'defeated';
    this.say('defeat');
    this.hidden = false;
    this.timers = [];
    for (const m of this.telegraphs) {
      this.scene.tweens.killTweensOf(m);
      m.destroy();
    }
    this.telegraphs.clear();
    this.setPose('defeat');
    this.scene.updateHud();
    this.burst(this.sprite.x, this.sprite.y - 10, 'menu_spark', [this.setup.furiousTint, 0xffd54f, 0xffffff, 0xd81b60], 40, 170);
    this.scene.tweens.killTweensOf(this.sprite);
    // no spinning or shrinking: the boss stays standing, head down, and only fades when Roo leaves
    if (this.aura) this.aura.destroy();
    this.scene.play('door');
    this.after(1500, () => (this.foe ? this.scene.onDuelEnd() : this.onDefeated()));
  }
}
