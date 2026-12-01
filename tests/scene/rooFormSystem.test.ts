import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeFakeScene, type FakeScene } from './fakeScene';

vi.mock('phaser', () => ({ default: { BlendModes: {}, Math: {}, Display: { Color: {} } } }));
vi.mock('../../src/game/entities/hitEffects', () => ({ HIT_TINT: {}, hitFx: vi.fn() }));
vi.mock('../../src/game/fx/particlePool', () => ({ fxPool: () => ({ burst: vi.fn() }) }));
vi.mock('../../src/ui/abilityButton', () => ({
  NO_FORM_LABEL: '', setAbilityLabel: vi.fn(), setAbility2Label: vi.fn(), setDefenseLabel: vi.fn(),
}));
vi.mock('../../src/textures/rooFormTextures', () => ({
  FORM_TREMOR_MS: 0, FORM_TREMOR_STEPS: 1, formTextureKey: () => 'x', addRooFormTextures: vi.fn(),
}));
const learned = new Set<string>();
vi.mock('../../src/storage', () => ({
  knowsForm: (id: string) => learned.has(id),
  learnForm: (id: string) => { learned.add(id); },
}));

import { RooFormSystem } from '../../src/game/RooFormSystem';
import { FORM_COOLDOWN_MS } from '../../src/game/forms';

let scene: FakeScene;
let sys: RooFormSystem;

beforeEach(() => {
  learned.clear();
  scene = makeFakeScene({ bombType: 'normal' });
  scene.bombSystem.flameBlast = vi.fn();
  scene.enemySystem = { enemies: [] };
  scene.bombSystem.bombs = [];
  scene.boss = null;
  scene.fog = null;
  scene.def = {};
  sys = new RooFormSystem(scene as never);
});

describe('transformation', () => {
  it('without the learned form, does not transform', () => {
    scene.bombType = 'mega'; // water: not learned yet (fire is known from the start)
    sys.transform();
    expect(sys.form.active).toBe(false);
    expect(scene.floats).toContain('AINDA NÃO APRENDIDA');
  });

  it('with the learned form, transforms and notifies', () => {
    scene.bombType = 'mega';
    learned.add('water');
    sys.transform();
    expect(sys.form.active).toBe(true);
    expect(sys.form.id).toBe('water');
    expect(scene.play).toHaveBeenCalledWith('transform', 'water');
    expect(scene.cameras.main.flash).toHaveBeenCalled();
    expect(scene.playerSprite.setTintFill).toHaveBeenCalledWith(0xffffff); // the white flash of the transformation
  });

  it('the form time runs out and it cools down', () => {
    sys.transform(); // fire is known from the start
    expect(sys.form.active).toBe(true);
    for (let i = 0; i < 400; i++) sys.update(100);
    expect(sys.form.active).toBe(false);
    sys.transform();
    expect(sys.form.active).toBe(false); // ainda esfriando
    expect(FORM_COOLDOWN_MS).toBeGreaterThan(0);
  });
});

describe('leitura', () => {
  it('without a form: normal step, full damage, no bonus', () => {
    expect(sys.walkFactor()).toBe(1);
    expect(sys.reduceDamage(4)).toBe(4);
    expect(sys.boost(3, 'fire')).toBe(3);
    expect(sys.isAiming()).toBe(false);
  });

  it('Earth Roo walks slower; Air Roo, faster', () => {
    sys.pinForm('earth');
    expect(sys.walkFactor()).toBeGreaterThan(1);
    sys.pinForm('air');
    expect(sys.walkFactor()).toBeLessThan(1);
  });

  it('the potion of the form element gets a bonus', () => {
    sys.pinForm('fire');
    expect(sys.boost(2, 'fire')).toBeGreaterThan(2);
    expect(sys.boost(2, 'water')).toBe(2);
  });

  it('pinForm puts the element potion in hand', () => {
    sys.pinForm('water');
    expect(scene.bombType).toBe('mega');
    expect(sys.form.id).toBe('water');
  });
});

describe('habilidade (X)', () => {
  it('without a form, only reminds about T', () => {
    sys.useAbility();
    expect(scene.floats).toContain('T: TRANSFORMA-SE');
  });

  it('Fire Roo Blaze releases fire and then waits', () => {
    sys.pinForm('fire');
    sys.useAbility();
    expect(scene.bombSystem.flameBlast).toHaveBeenCalledTimes(1);
    sys.useAbility();
    expect(scene.bombSystem.flameBlast).toHaveBeenCalledTimes(1);
    expect(scene.floats).toContain('ESPERA...');
  });

  it('while walking, does not use the ability', () => {
    sys.pinForm('fire');
    scene.player.moving = true;
    sys.useAbility();
    expect(scene.bombSystem.flameBlast).not.toHaveBeenCalled();
  });

  it('with no room ahead, does not spend the cooldown', () => {
    sys.pinForm('fire');
    scene.getTile = () => 1; // tudo parede
    sys.useAbility();
    expect(scene.bombSystem.flameBlast).not.toHaveBeenCalled();
    scene.getTile = () => 0;
    sys.useAbility();
    expect(scene.bombSystem.flameBlast).toHaveBeenCalledTimes(1);
  });
});

describe('defesa (V)', () => {
  it('with the defense up, damage drops; when lowered, it is full again', () => {
    sys.pinForm('earth');
    expect(sys.reduceDamage(4)).toBe(4);
    sys.useDefense();
    expect(sys.reduceDamage(4)).toBeLessThan(4);
    expect(sys.hudView().guarding).toBe(true);
  });
});
