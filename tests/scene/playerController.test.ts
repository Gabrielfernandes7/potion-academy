import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '../../src/config';
import { makeFakeScene, type FakeScene } from './fakeScene';

vi.mock('../../src/game/fx/battleFx', () => ({ stepDust: vi.fn() }));
vi.mock('../../src/game/entities/hitEffects', () => ({ HIT_TINT: { fire: 1, water: 2, earth: 3, air: 4 }, hitFx: vi.fn() }));

import { PlayerController } from '../../src/game/PlayerController';

const T = CONFIG.tile;
let scene: FakeScene;
let ctl: PlayerController;

beforeEach(() => {
  scene = makeFakeScene();
  ctl = new PlayerController(scene as never);
});

describe('movimento', () => {
  it('walks one tile and arrives at its center', () => {
    ctl.tryMove(1, 0);
    expect(scene.player.moving).toBe(true);
    expect(scene.player.gridX).toBe(2);
    ctl.advance(10_000);
    expect(scene.player.moving).toBe(false);
    expect(scene.playerSprite.x).toBe(T * 2 + T / 2);
    expect(scene.pickupSystem.checkPickups).toHaveBeenCalled();
    expect(scene.checkWin).toHaveBeenCalled();
  });

  it('blocked tile: does not walk, only turns and stays still', () => {
    scene.isFree = () => false;
    ctl.tryMove(0, -1);
    expect(scene.player.moving).toBe(false);
    expect(scene.player.gridY).toBe(1);
    expect(scene.player.dir).toEqual({ x: 0, y: -1 });
    expect(scene.playIdle).toHaveBeenCalled();
  });

  it('does not start another step in the middle of a step', () => {
    ctl.tryMove(1, 0);
    ctl.tryMove(1, 0);
    expect(scene.player.gridX).toBe(2);
  });

  it('on foot in a straight line, the leftover time goes to the next step', () => {
    ctl.tryMove(1, 0);
    const d = ctl.moveDuration();
    ctl.advance(d + 20); // sobra 20 ms
    ctl.tryMove(1, 0);
    ctl.advance(d - 20); // with the leftover, completes the second step
    expect(scene.player.moving).toBe(false);
    expect(scene.player.gridX).toBe(3);
  });

  it('standing still without a new step, the leftover is dropped and walking turns into standing', () => {
    ctl.tryMove(1, 0);
    ctl.advance(ctl.moveDuration() + 50);
    scene.playerSprite.anims.currentAnim = { key: 'roo_walk_side' };
    scene.playerSprite.anims.timeScale = 2;
    ctl.settle();
    expect(scene.playerSprite.anims.timeScale).toBe(1);
    expect(scene.playIdle).toHaveBeenCalled();
  });

  it('speed and weight change the tile time', () => {
    const base = ctl.moveDuration();
    scene.player.speedUp = 2;
    expect(ctl.moveDuration()).toBeLessThan(base);
    scene.forms.walkFactor = () => 1.2;
    scene.player.speedUp = 0;
    expect(ctl.moveDuration()).toBeCloseTo(base * 1.2, 6);
  });

  it('steer: the last arrow pressed wins; with nothing held, stays still', () => {
    const none = { up: false, down: false, left: false, right: false };
    ctl.steer(none, none);
    expect(scene.player.moving).toBe(false);
    ctl.steer({ ...none, right: true }, { ...none, right: true });
    expect(scene.player.gridX).toBe(2);
  });

  it('tile() comes from the sprite position, not the grid', () => {
    scene.playerSprite.x = T * 3 + 5;
    scene.playerSprite.y = T * 2 + 1;
    expect(ctl.tile()).toEqual({ x: 3, y: 2 });
  });
});

describe('dano', () => {
  it('contact takes one neutral hit and grants invulnerability', () => {
    ctl.damage();
    expect(scene.player.hp).toBeLessThan(24);
    expect(scene.player.invulnerable).toBe(CONFIG.invulnTime);
    expect(ctl.lastCause).toBe('contact');
    expect(scene.play).toHaveBeenCalledWith('hurt');
  });

  it('invulnerable: takes no damage, unless it is the overtime', () => {
    scene.player.invulnerable = 500;
    ctl.damage();
    expect(scene.player.hp).toBe(24);
    ctl.damage(true);
    expect(scene.player.hp).toBeLessThan(24);
    expect(ctl.lastCause).toBe('overtime');
  });

  it('fire hurts more than water', () => {
    const fire = makeFakeScene();
    new PlayerController(fire as never).damage(false, 'fire');
    const water = makeFakeScene();
    new PlayerController(water as never).damage(false, 'water');
    expect(fire.player.hp).toBeLessThan(water.player.hp);
  });

  it('the form defense reduces damage and shows DEFENDIDO', () => {
    scene.forms.reduceDamage = (d: number) => d / 2;
    ctl.damage();
    expect(scene.floats).toContain('DEFENDIDO');
  });

  it('in the duel Roo only watches', () => {
    scene.duel = {};
    ctl.damage();
    expect(scene.player.hp).toBe(24);
  });

  it('zero life calls game over and never goes negative', () => {
    scene.player.hp = 1;
    ctl.damage(false, 'fire');
    expect(scene.player.hp).toBe(0);
    expect(scene.triggerGameOver).toHaveBeenCalled();
  });

  it('an explosion on Roo tile hits only once', () => {
    const t = ctl.tile();
    scene.bombSystem.explosions.push({ key: `${t.x},${t.y}`, element: 'fire' });
    ctl.checkHit();
    const hp = scene.player.hp;
    expect(hp).toBeLessThan(24);
    scene.player.invulnerable = 0;
    ctl.checkHit();
    expect(scene.player.hp).toBe(hp);
  });

  it('an explosion on another tile does not hit', () => {
    scene.bombSystem.explosions.push({ key: '9,9', element: 'fire' });
    ctl.checkHit();
    expect(scene.player.hp).toBe(24);
  });

  it('reset clears the cause and the direction', () => {
    ctl.damage();
    ctl.reset();
    expect(ctl.lastCause).toBeNull();
    expect(ctl.lastDir).toEqual({ x: 0, y: 0 });
  });
});

describe('damage pose', () => {
  it('taking damage asks for the shrink pose', () => {
    ctl.damage(false, undefined);
    expect(scene.playPose).toHaveBeenCalledWith('hurt');
  });
});
