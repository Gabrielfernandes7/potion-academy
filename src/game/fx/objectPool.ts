// Reuses scene objects (explosion images, floating texts) instead of creating and destroying them for every effect:
// creating a text creates a canvas texture, and creating and destroying dozens of images per explosion fills the garbage
// collector, which shows up on phones as stutter. `release` hides the object and returns it; `acquire` takes a hidden one (or
// creates a new one if there is none).
import Phaser from 'phaser';

export class ObjectPool<T extends Phaser.GameObjects.GameObject & { setVisible(v: boolean): unknown }> {
  private readonly free: T[] = [];

  constructor(private readonly make: () => T) {}

  acquire(): T {
    // discards what the scene destroyed while it was stored (a stage restart, for example)
    while (this.free.length > 0) {
      const o = this.free.pop() as T;
      if (o.scene) { o.setVisible(true); return o; }
    }
    return this.make();
  }

  release(o: T): void {
    o.setVisible(false);
    this.free.push(o);
  }

  /** How many objects are stored (for the tests). */
  get idle(): number {
    return this.free.length;
  }
}
