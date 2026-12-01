// Touch input: d-pad and DOM buttons feed the game without depending on the keyboard.
// The logic (state/consumption) does not touch the DOM, so it is testable; only bind() uses the DOM.

export type TouchDir = 'up' | 'down' | 'left' | 'right';
export type TouchAction = 'bomb' | 'detonate' | 'cycle' | 'pause' | 'transform' | 'ability' | 'ability2' | 'defense';

const DIRS: TouchDir[] = ['up', 'down', 'left', 'right'];
/** All the names a touch button (data-touch) can have: the contract tests check index.html against this. */
export const TOUCH_NAMES: readonly string[] = [...DIRS, 'bomb', 'detonate', 'cycle', 'pause', 'transform', 'ability', 'ability2', 'defense'];

export class TouchInput {
  held: Record<TouchDir, boolean> = { up: false, down: false, left: false, right: false };
  private justDirs = new Set<TouchDir>();
  private justActions = new Set<TouchAction>();
  private activity = false;
  private pendingRelease = new Set<TouchDir>();

  press(name: TouchDir | TouchAction): void {
    this.activity = true;
    if ((DIRS as string[]).includes(name)) {
      const dir = name as TouchDir;
      this.held[dir] = true;
      this.justDirs.add(dir);
      this.pendingRelease.delete(dir); // touched again: cancels the delayed release
    } else {
      this.justActions.add(name as TouchAction);
    }
  }

  // If the finger lifts before the game reads the touch (one frame), the release is delayed until the end
  // of the frame (clearJust), so a quick tap still counts as one step.
  release(name: TouchDir | TouchAction): void {
    if (!(DIRS as string[]).includes(name)) return;
    const dir = name as TouchDir;
    if (this.justDirs.has(dir)) this.pendingRelease.add(dir);
    else this.held[dir] = false;
  }

  releaseAll(): void {
    for (const d of DIRS) this.held[d] = false;
    this.pendingRelease.clear();
  }

  // "Just pressed": true only once per touch.
  consumeDir(d: TouchDir): boolean {
    return this.justDirs.delete(d);
  }

  consumeAction(a: TouchAction): boolean {
    return this.justActions.delete(a);
  }

  // Called at the end of each input frame.
  clearJust(): void {
    this.justDirs.clear();
    this.justActions.clear();
    for (const d of this.pendingRelease) this.held[d] = false;
    this.pendingRelease.clear();
  }

  get anyHeld(): boolean {
    return DIRS.some(d => this.held[d]);
  }

  // Has there been any touch since the last check? (used to wake the character)
  consumeActivity(): boolean {
    const a = this.activity;
    this.activity = false;
    return a;
  }

  // Binds buttons marked with data-touch="up|down|left|right|bomb|detonate|cycle|pause|transform|ability".
  bind(root: ParentNode): void {
    root.querySelectorAll<HTMLElement>('[data-touch]').forEach(el => {
      const name = el.dataset.touch as TouchDir | TouchAction;
      el.addEventListener('pointerdown', e => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        el.classList.add('pressed');
        this.press(name);
      });
      const up = (): void => {
        el.classList.remove('pressed');
        this.release(name);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', e => e.preventDefault());
    });
  }
}

export const touch = new TouchInput();
