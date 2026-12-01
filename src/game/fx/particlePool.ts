// Shared particles. Creating an emitter per effect (one per tile hit by an explosion, one per hit, one per
// dust puff) filled the frame with new objects, timers and garbage collection: that is what stuttered during explosions, especially
// on phones. Here there is one emitter per effect type, created the first time and reused: each effect is just an
// `explode(contagem, x, y)` nele.
import Phaser from 'phaser';

type EmitterConfig = Phaser.Types.GameObjects.Particles.ParticleEmitterConfig;

const pools = new WeakMap<Phaser.Scene, ParticlePool>();

export class ParticlePool {
  private readonly emitters = new Map<string, Phaser.GameObjects.Particles.ParticleEmitter>();

  constructor(private readonly scene: Phaser.Scene) {}

  /** Emits `count` particles at (x, y). `key` identifies the effect: the configuration only applies the first time. */
  burst(key: string, texture: string, config: EmitterConfig, x: number, y: number, count: number, depth = 10): void {
    let e = this.emitters.get(key);
    if (!e || !e.scene) {
      e = this.scene.add.particles(0, 0, texture, { ...config, emitting: false }).setDepth(depth);
      this.emitters.set(key, e);
    }
    e.explode(count, x, y);
  }

  /** How many emitters exist now (for the tests and to watch for leaks). */
  get size(): number {
    return this.emitters.size;
  }
}

/** The scene's particle set (created the first time and discarded when the scene shuts down). */
export function fxPool(scene: Phaser.Scene): ParticlePool {
  let pool = pools.get(scene);
  if (!pool) {
    pool = new ParticlePool(scene);
    pools.set(scene, pool);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => pools.delete(scene));
  }
  return pool;
}
