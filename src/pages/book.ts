// The Book of Roo (book.html): a 12-spread book with animated engravings, page turning, margin glosses and optional
// music. The text lives in game/book.ts, the scenes in bookScenes.ts. The characters in the engravings are the game's own:
// the textures come from a hidden Phaser (as in birthScene.ts and the manuscript) and are copied to plain canvases.
import '../canvasGuard'; // first of all: without pixel reads, Phaser crashes on load (see canvasGuard.ts)
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/400-italic.css';
import '@fontsource/nunito/700.css';
import '../styles/book.css';
import Phaser from 'phaser';
import { audio } from '../audio/AudioEngine';
import { BOOK, pageIndexOf } from '../game/book';
import { voynichLines } from '../game/voynich';
import type { Sprites } from './bookDraw';
import { BOOK_SCENES, SCENE_SPRITES } from './bookScenes';
import { bootPage, prepareTextures } from './shared';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = (): boolean => window.matchMedia('(max-width: 820px)').matches;

let sprites: Sprites = {};
let idx = pageIndexOf(location.hash.slice(1));
let turning = false;
let musicOn = false;
let rafId = 0;
let t0 = performance.now();

// ---------------------------------------------------------------- the game textures, copied to plain canvases

function loadAllSprites(): Promise<Sprites> {
  return new Promise<Sprites>(resolve => {
    class Gen extends Phaser.Scene {
      constructor() { super('LivroGen'); }
      create(): void {
        const out: Sprites = {};
        try {
          prepareTextures(this, { bubble: true });
          for (const key of SCENE_SPRITES) {
            if (!this.textures.exists(key)) continue;
            const src = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
            const copy = document.createElement('canvas');
            copy.width = src.width;
            copy.height = src.height;
            copy.getContext('2d')?.drawImage(src, 0, 0);
            out[key] = copy;
          }
        } catch { /* no sprites: the scenes still draw the scenery */ }
        resolve(out);
        this.game.destroy(true);
      }
    }
    bootPage(Gen);
  });
}

// ---------------------------------------------------------------- a gravura animada

function paint(): void {
  const canvas = $<HTMLCanvasElement>('scene');
  const c = canvas.getContext('2d');
  if (!c) return;
  c.imageSmoothingEnabled = false;
  BOOK_SCENES[BOOK[idx].scene](c, (performance.now() - t0) / 1000, sprites);
}

function loop(): void {
  cancelAnimationFrame(rafId);
  if (reduced) { t0 = performance.now() - 4000; paint(); return; } // reduced motion: a still, well-lit engraving
  let ultimo = 0;
  const step = (agora: number): void => {
    if (!document.hidden && agora - ultimo > 33) { ultimo = agora; paint(); } // 30 frames per second is enough for pixel art
    rafId = requestAnimationFrame(step);
  };
  rafId = requestAnimationFrame(step);
}

// ---------------------------------------------------------------- the spread on screen

function fill(i: number): void {
  const p = BOOK[i];
  $('rubric').textContent = p.rubric;
  $('title').textContent = p.title;
  const text = $('text');
  text.textContent = '';
  p.text.forEach((par, k) => {
    const el = document.createElement('p');
    el.textContent = par;
    el.style.setProperty('--i', String(k)); // each paragraph appears a little after the previous one
    text.append(el);
  });
  $('gloss-text').textContent = p.gloss.text;
  $('caption').textContent = p.caption;
  $('folio-left').textContent = p.folio;
  $('folio-right').textContent = `${i + 1} / ${BOOK.length}`;
  $('marginalia').textContent = voynichLines(p.id, 2, 4).join('  ·  ');
  $('scene').setAttribute('aria-label', p.caption);
  $('prev').toggleAttribute('disabled', i === 0);
  $('next').toggleAttribute('disabled', i === BOOK.length - 1);
  document.querySelectorAll<HTMLButtonElement>('#dots button').forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
  document.title = `${p.title} · O Livro de Roo`;
  history.replaceState(null, '', `#${p.id}`);
  t0 = performance.now(); // the scene starts from the beginning
  if (musicOn) audio.playTrack(p.track);
  $('pg-right').scrollTop = 0;
  window.scrollTo({ top: 0 });
}

// The turn: the right page folds around the spine, the content swaps, and the left one opens (and the reverse when
// going back). On narrow screens or with reduced motion, just a soft swap.
async function turn(delta: 1 | -1): Promise<void> {
  const target = idx + delta;
  if (turning || target < 0 || target >= BOOK.length) return;
  turning = true;
  const dir = $('pg-right');
  const esq = $('pg-left');
  const livre = reduced || narrow() || typeof dir.animate !== 'function';
  if (livre) {
    idx = target;
    fill(idx);
    turning = false;
    return;
  }
  const dobra = (el: HTMLElement, origin: string, de: number, ate: number, easing: string): Promise<unknown> => {
    el.style.transformOrigin = origin;
    return el.animate(
      [
        { transform: `rotateY(${de}deg)`, filter: `brightness(${de === 0 ? 1 : 0.72})` },
        { transform: `rotateY(${ate}deg)`, filter: `brightness(${ate === 0 ? 1 : 0.72})` },
      ],
      { duration: 260, easing, fill: 'both' },
    ).finished;
  };
  if (delta > 0) {
    await dobra(dir, 'left center', 0, -88, 'ease-in');
    idx = target;
    fill(idx);
    dir.style.transform = '';
    await dobra(esq, 'right center', 88, 0, 'ease-out');
  } else {
    await dobra(esq, 'right center', 0, 88, 'ease-in');
    idx = target;
    fill(idx);
    esq.style.transform = '';
    await dobra(dir, 'left center', -88, 0, 'ease-out');
  }
  for (const el of [dir, esq]) el.getAnimations().forEach(a => a.cancel());
  turning = false;
}

// ---------------------------------------------------------------- music (optional: browsers require a click)

function music(): void {
  musicOn = !musicOn;
  const btn = $('music');
  btn.setAttribute('aria-pressed', String(musicOn));
  btn.textContent = `Música: ${musicOn ? 'ligada' : 'desligada'}`;
  if (musicOn) {
    audio.unlock();
    audio.enabled = true;
    audio.playTrack(BOOK[idx].track);
  } else {
    audio.stop();
    audio.enabled = false;
  }
}

// ---------------------------------------------------------------- wiring

function buildPoints(): void {
  const ol = $('dots');
  BOOK.forEach((p, k) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${k + 1}. ${p.title}`);
    b.title = p.title;
    b.addEventListener('click', () => { void ir(k); });
    li.append(b);
    ol.append(li);
  });
}

async function ir(target: number): Promise<void> {
  // a big jump becomes a direct swap; neighbouring steps use the turn
  if (Math.abs(target - idx) === 1) { await turn(target > idx ? 1 : -1); return; }
  if (target === idx || turning) return;
  idx = target;
  fill(idx);
}

function bindInput(): void {
  $('prev').addEventListener('click', () => { void turn(-1); });
  $('next').addEventListener('click', () => { void turn(1); });
  $('music').addEventListener('click', music);
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); void turn(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); void turn(-1); }
    else if (e.key === 'Home') void ir(0);
    else if (e.key === 'End') void ir(BOOK.length - 1);
  });
  window.addEventListener('hashchange', () => { const k = pageIndexOf(location.hash.slice(1)); if (k !== idx) void ir(k); });
  // swiping turns the page
  let x0 = 0;
  let y0 = 0;
  const book = $('book');
  book.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  book.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) void turn(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) t0 = performance.now() - 2000; });
}

async function start(): Promise<void> {
  sprites = await loadAllSprites();
  buildPoints();
  bindInput();
  $('loading').hidden = true;
  $('binding').hidden = false;
  $('controls').hidden = false;
  fill(idx);
  loop();
}

void start();
