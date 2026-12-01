// Roo's control during the match: hand-driven stepping, direction choice, damage and explosion hits.
// MainScene holds the state (player, sprite) and delegates here; the math lives in movement.ts,
// playerInput.ts e entities/roo.ts.
import { buzz } from '../ui/haptics';
import { CONFIG, ElementId } from '../config';
import type { MainScene } from '../scenes/MainScene';
import { deathTip, type DeathCause } from './deathTip';
import { damageToRoo } from './entities/roo';
import { HIT_TINT, hitFx } from './entities/hitEffects';
import { stepDust } from './fx/battleFx';
import { advanceStep, beginStep, facingFor, lerp, moveDurationMs, tileCenter, walkTimeScale, type StepState } from './movement';
import { chooseMove, nextLastDir, type Dir, type DirFlags } from './playerInput';

export class PlayerController {
  lastDir: Dir = { x: 0, y: 0 };
  lastCause: DeathCause | null = null; // what hurt Roo last (hint on the defeat screen)
  private moveFrom = { x: 0, y: 0 };
  private moveTo = { x: 0, y: 0 };
  private step: StepState = beginStep(0, 220);
  private stepCount = 0; // dust comes out every two steps

  constructor(private readonly scene: MainScene) {}

  /** Resets the state for a new match. */
  reset(): void {
    this.lastDir = { x: 0, y: 0 };
    this.lastCause = null;
    this.step = beginStep(0, 220);
  }

  tip(): { by: string; tip: string } {
    return deathTip(this.lastCause);
  }

  // Tile where the player actually is (sprite position, like damage).
  tile(): { x: number; y: number } {
    const T = CONFIG.tile;
    const s = this.scene.playerSprite;
    return { x: Math.floor(s.x / T), y: Math.floor(s.y / T) };
  }

  moveDuration(): number {
    const s = this.scene;
    return moveDurationMs(CONFIG.baseMoveDuration, s.player.speedUp) * (s.forms?.walkFactor() ?? 1); // Roo Terra: o peso
  }

  // Hand-driven movement (not a tween): the time left over on reaching a tile goes to the next
  // step, so walking in a straight line has constant speed, with no pause between tiles.
  moveToTile(nx: number, ny: number, duration: number): void {
    const s = this.scene;
    s.player.gridX = nx;
    s.player.gridY = ny;
    s.player.moving = true;
    this.moveFrom = { x: s.playerSprite.x, y: s.playerSprite.y };
    // a little dust at the feet every two steps; Air Roo floats and raises no dust
    if (++this.stepCount % 2 === 0 && s.forms?.form?.formElement !== 'air') stepDust(s, this.moveFrom.x, this.moveFrom.y + CONFIG.tile * 0.35);
    this.moveTo = { x: tileCenter(nx, CONFIG.tile), y: tileCenter(ny, CONFIG.tile) };
    this.step = beginStep(this.step.carry, duration);
    s.playWalk();
    s.playerSprite.anims.timeScale = walkTimeScale(duration);
  }

  // Advances the current step; on arrival, keeps the leftover time and frees the next step.
  advance(delta: number): void {
    const s = this.scene;
    if (!s.player.moving) return;
    const tick = advanceStep(this.step, delta);
    this.step = tick.state;
    s.playerSprite.x = lerp(this.moveFrom.x, this.moveTo.x, tick.t);
    s.playerSprite.y = lerp(this.moveFrom.y, this.moveTo.y, tick.t);
    if (!tick.finished) return;
    // no playIdle here: if the key is still held, the next step continues the same cycle
    s.player.moving = false;
    s.pickupSystem.checkPickups();
    s.checkWin();
  }

  tryMove(dx: number, dy: number): void {
    const s = this.scene;
    if (s.player.moving) return;
    s.player.dir = { x: dx, y: dy };
    s.player.facing = facingFor(dx, dy, s.player.facing);
    const nx = s.player.gridX + dx;
    const ny = s.player.gridY + dy;
    if (!s.isFree(nx, ny)) {
      s.playIdle();
      return;
    }
    this.moveToTile(nx, ny, this.moveDuration());
  }

  /** Direction input for one frame: updates the last arrow and takes a step, if standing still. */
  steer(just: DirFlags, held: DirFlags): void {
    this.lastDir = nextLastDir(this.lastDir, just);
    if (this.scene.player.moving) return;
    const d = chooseMove(this.lastDir, held);
    if (d) this.tryMove(d.x, d.y);
  }

  /** End of frame: if no new step started, the leftover time is dropped and walking turns into standing. */
  settle(): void {
    const s = this.scene;
    if (s.player.moving) return;
    this.step = beginStep(0, this.step.length);
    if (s.playerSprite.anims.currentAnim?.key.startsWith('roo_walk_')) {
      s.playerSprite.anims.timeScale = 1;
      s.playIdle();
    }
  }

  // Damage to Roo; the element effect lives in game/entities/hitEffects.ts.
  damage(bypassInvuln = false, element?: ElementId): void {
    const s = this.scene;
    if (s.duel) return; // Roo only watches the duel
    if (!bypassInvuln && s.player.invulnerable > 0) return;
    this.lastCause = bypassInvuln ? 'overtime' : element ?? 'contact';
    const raw = damageToRoo(element, s.forms.profile()); // when transformed, what hurts Roo changes
    const amount = s.forms.reduceDamage(raw); // with the form's defense up, damage is halved
    if (amount < raw) s.floatingText(s.player.gridX, s.player.gridY - 1, 'DEFENDIDO', '#bfe6ff', 11, 700);
    s.player.hp -= amount;
    s.player.invulnerable = CONFIG.invulnTime;
    s.floatingText(s.player.gridX, s.player.gridY, `-${amount}`, '#ff8a80');
    s.updateHud();
    s.play('hurt');
    buzz(45);
    s.playPose('hurt');
    s.playerSprite.setTint(element ? HIT_TINT[element] : 0xff5252);
    if (element) hitFx(s, s.playerSprite.x, s.playerSprite.y - 8, element);
    s.tweens.add({
      targets: s.playerSprite, alpha: 0.3,
      duration: 120, yoyo: true, repeat: 5,
      onComplete: () => {
        s.playerSprite.setAlpha(1);
        s.playerSprite.clearTint();
      },
    });
    if (s.player.hp <= 0) {
      s.player.hp = 0;
      s.updateHud();
      s.triggerGameOver();
    }
  }

  checkHit(): void {
    const s = this.scene;
    if (s.player.invulnerable > 0) return;
    const t = this.tile();
    const key = `${t.x},${t.y}`;
    const blast = s.bombSystem.explosions.find(e => e.key === key && !e.hitPlayer);
    if (blast) {
      blast.hitPlayer = true;
      this.damage(false, blast.element);
    }
  }
}
