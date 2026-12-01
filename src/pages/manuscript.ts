// The Alchemist's Manuscript (/manuscript.html): one card page per character, in the style of an alchemist's
// manuscript. The data comes from game/manuscript.ts; the drawings, from the same procedural textures as the game.
import '../canvasGuard'; // first of all: without pixel reads, Phaser crashes on load (see canvasGuard.ts)
import '@fontsource/cinzel/700.css';
// IM Fell English (OFL): the printing type of the 16th and 17th centuries, in place of Nunito. Only the Latin, roman and italic.
import '@fontsource/im-fell-english/latin-400.css';
import '@fontsource/im-fell-english/latin-400-italic.css';
import '../styles/manuscript.css';
import Phaser from 'phaser';
import { ELEMENTS, ElementId } from '../config';
import { FORM_PREVIEW, bootPage, prepareTextures } from './shared';
import { arenaWins, isStageCompleted } from '../storage';
import { isStageUnlocked } from '../game/stages/mapRules';

// Paper texture (grain and fibers), generated once on a canvas and kept as an image. It used to be an
// SVG filter (feTurbulence) in the CSS, which the browser redid on every scroll; on phones that was heavy.
function paperGrain(w: number, h: number, alpha: number, streaks: boolean, rgb: [number, number, number]): string | null {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(w, h);
  // noise by rows (fibers) or by pixel (grain), smoothed so it does not look flat
  let prev = 0;
  for (let y = 0; y < h; y++) {
    const row = Math.random();
    for (let x = 0; x < w; x++) {
      const v = streaks ? row : Math.random();
      prev = prev * 0.6 + v * 0.4;
      const i = (y * w + x) * 4;
      img.data[i] = rgb[0];
      img.data[i + 1] = rgb[1];
      img.data[i + 2] = rgb[2];
      img.data[i + 3] = Math.round(prev * alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return `url("${cv.toDataURL('image/png')}")`;
}

function setPaperGrain(): void {
  const root = document.documentElement.style;
  const fine = paperGrain(260, 260, 0.24, false, [97, 64, 26]);
  const wash = paperGrain(400, 400, 0.16, true, [115, 77, 31]);
  if (fine) root.setProperty('--grain-fine', fine);
  if (wash) root.setProperty('--grain-wash', wash);
}
setPaperGrain();
import { MANUSCRIPT, ManuscriptEntry, GROUPS, entryById, isEntryOpen, statsOf } from '../game/manuscript';
import { LATIN, elementIconSvg } from '../ui/elementIcons';
import { SECTIONS, folioLabel, voynichLines } from '../game/voynich';
import { ornamentSvg, starBullet } from '../ui/ornaments';

const ALL = new URLSearchParams(location.search).has('all'); // ?all opens every page (for checking)
const reached = (stage: number): boolean => ALL || isStageUnlocked(stage, isStageCompleted);
const beaten = arenaWins(); // bosses beaten in the Arena also open the page
const open = (e: ManuscriptEntry): boolean => ALL || isEntryOpen(e, reached, beaten);

const ELEMENT_ORDER: ElementId[] = ['fire', 'water', 'earth', 'air'];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

// SVG icon of the attribute (drawn by us in ui/elementIcons.ts; only fixed strings).
function icon(element: ElementId, size: number): HTMLElement {
  const s = el('span', 'ico');
  s.innerHTML = elementIconSvg(element, size);
  return s;
}

// Element chip: the icon and the name.
function chip(element: ElementId, extra?: string): HTMLElement {
  const def = ELEMENTS[element];
  const c = el('span', 'chip');
  c.append(icon(element, 26), el('span', undefined, extra ? `${def.name} ${extra}` : def.name));
  return c;
}

function mult(m: number): string {
  if (m === 0) return 'imune';
  return `×${String(m).replace('.', ',')}`;
}

// Drawing of the character on screen, scaled up without smoothing; with two or more frames, it moves.
let timer: number | undefined;
function drawSprite(scene: Phaser.Scene, entry: ManuscriptEntry, locked: boolean): HTMLElement {
  const frames = entry.sprite.frames.map(k => scene.textures.get(k).getSourceImage() as CanvasImageSource & { width: number; height: number });
  const w = frames[0].width * entry.sprite.zoom;
  const h = frames[0].height * entry.sprite.zoom;
  const canvas = el('canvas', locked ? 'sprite closed' : 'sprite');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  let i = 0;
  const paint = (): void => {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frames[i % frames.length], 0, 0, w, h);
    i++;
  };
  paint();
  if (frames.length > 1 && !locked) timer = window.setInterval(paint, entry.sprite.ms ?? (entry.id === 'roo' ? 180 : 520));
  return canvas;
}

function page(scene: Phaser.Scene, entry: ManuscriptEntry): HTMLElement {
  const locked = !open(entry);
  const stats = statsOf(entry);
  const root = el('article', `leaf group-${entry.group}${locked ? ' locked' : ''}`);

  const head = el('header', 'leaf-top');
  if (stats && !locked) {
    const seal = el('div', 'seal');
    seal.append(icon(stats.attribute.element, 54));
    seal.title = `${stats.attribute.name} (${stats.attribute.alchemy})`;
    head.append(seal);
  } else {
    const empty = el('div', 'seal empty');
    if (locked) empty.textContent = '?';
    else empty.innerHTML = starBullet(34);
    head.append(empty);
  }
  const titles = el('div');
  titles.append(el('p', 'group', GROUPS[entry.group]), el('h2', undefined, locked ? '???' : entry.name), el('p', 'title', locked ? 'Página ainda em branco' : entry.title));
  head.append(titles);
  // right side of the leaf, as in codices: folio (numbered later, in another ink), section and its drawing
  const side = el('div', 'leaf-side');
  const orn = el('span', 'ornament-box');
  orn.innerHTML = ornamentSvg(entry.section, 88);
  side.append(el('span', 'folio', folioLabel(MANUSCRIPT.indexOf(entry) + 12)), orn, el('span', 'section', SECTIONS[entry.section].name));
  head.append(side);
  root.append(head);

  const body = el('div', 'leaf-body');
  const fig = el('figure', 'portrait');
  const medal = el('div', 'medallion');
  medal.append(drawSprite(scene, entry, locked));
  // Voynichese caption: like the labels next to the plants in the codex, it says nothing
  const eva = el('div', 'eva');
  for (const line of voynichLines(locked ? `selado-${entry.id}` : entry.id, 3, 3)) {
    const p = el('p');
    p.innerHTML = starBullet(11);
    p.append(document.createTextNode(line));
    eva.append(p);
  }
  eva.append(el('small', undefined, 'legenda em escrita ainda não decifrada'));
  fig.append(medal, el('figcaption', undefined, locked ? 'Visto em: ?' : `Visto em: ${entry.seenIn}`), eva);
  body.append(fig);

  const cards = el('section', 'cards');
  if (locked) {
    cards.append(el('p', 'blank', entry.sealed
      ? 'Esta página está selada, como o lugar de onde este chefe vem. Ela só se completa quando você o vencer na Arena de treino.'
      : 'Esta página se completa quando a Roo chegar a este personagem. Siga a jornada, e as anotações aparecem.'));
  } else if (stats) {
    // ATRIBUTO
    const attr = el('div', 'card');
    const a = el('div', 'attribute');
    const at = el('div');
    at.append(el('b', undefined, `${stats.attribute.name} · ${stats.attribute.alchemy}`), el('em', undefined, LATIN[stats.attribute.element]));
    a.append(icon(stats.attribute.element, 46), at);
    attr.append(el('h3', undefined, 'Atributo'), a);
    // VIDA
    const life = el('div', 'card');
    const bar = el('div', 'bar');
    bar.append(el('i'));
    life.append(el('h3', undefined, 'Vida'), bar, el('p', 'value', `${stats.life} pontos`));
    // STRENGTH
    const strength = el('div', 'card');
    strength.append(el('h3', undefined, 'Força'));
    const f = el('div', 'chips');
    for (const e of stats.strength.immune) f.append(chip(e, '(imune)'));
    for (const e of stats.strength.resists) f.append(chip(e, '(resiste)'));
    if (!f.childElementCount) f.append(el('span', 'none', 'nenhuma resistência'));
    strength.append(f);
    // FRAQUEZA
    const weak = el('div', 'card weakness');
    weak.append(el('h3', undefined, 'Fraqueza'));
    const w = el('div', 'chips');
    for (const e of stats.weakness) w.append(chip(e, '(+50%)'));
    if (!w.childElementCount) w.append(el('span', 'none', 'nenhuma'));
    weak.append(w);
    // DANO RECEBIDO
    const tab = el('div', 'card wide');
    tab.append(el('h3', undefined, 'Dano que recebe de cada poção'));
    const row = el('div', 'table');
    for (const e of ELEMENT_ORDER) {
      const cell = el('div', 'cell');
      const m = stats.receives[e];
      cell.classList.toggle('plus', m > 1);
      cell.classList.toggle('minus', m < 1);
      cell.append(icon(e, 44), el('span', undefined, ELEMENTS[e].name), el('small', undefined, LATIN[e]), el('em', undefined, mult(m)));
      row.append(cell);
    }
    tab.append(row);
    cards.append(attr, life, strength, weak, tab);
  } else {
    cards.append(el('p', 'blank', 'Não luta. Aqui não há números: só confiança e cuidado.'));
  }
  body.append(cards);
  root.append(body);

  if (!locked) {
    const skills = el('section', 'abilities');
    skills.append(el('h3', undefined, 'Habilidades'));
    const list = el('div', 'list');
    for (const s of entry.abilities) {
      const card = el('div', 'card ability');
      card.append(el('h4', undefined, s.name), el('p', undefined, s.text));
      list.append(card);
    }
    skills.append(list);
    const note = el('section', 'note');
    note.append(el('h3', undefined, 'Nota do alquimista'), el('p', undefined, entry.note));
    root.append(skills, note);
  }
  return root;
}

class ManuscriptScene extends Phaser.Scene {
  private current = MANUSCRIPT[0].id;

  constructor() {
    super('Manuscrito');
  }

  create(): void {
    prepareTextures(this, { forms: FORM_PREVIEW, roughFilter: true }); // Roo's forms and the ink filter for the icons
    const wanted = new URLSearchParams(location.search).get('p') ?? location.hash.slice(1);
    if (wanted && entryById(wanted)) this.current = wanted;
    this.buildTabs();
    this.show(this.current);
    window.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') this.step(1);
      else if (e.key === 'ArrowLeft') this.step(-1);
    });
  }

  private step(d: number): void {
    const i = MANUSCRIPT.findIndex(e => e.id === this.current);
    this.show(MANUSCRIPT[(i + d + MANUSCRIPT.length) % MANUSCRIPT.length].id);
  }

  private buildTabs(): void {
    const nav = document.getElementById('tabs') as HTMLElement;
    nav.textContent = '';
    for (const e of MANUSCRIPT) {
      const b = el('button', `tab group-${e.group}`, open(e) ? e.name : '???');
      b.type = 'button';
      b.dataset.id = e.id;
      b.onclick = () => this.show(e.id);
      nav.append(b);
    }
  }

  private show(id: string): void {
    const entry = entryById(id);
    if (!entry) return;
    this.current = id;
    window.clearInterval(timer);
    history.replaceState(null, '', `?p=${id}${ALL ? '&all' : ''}`);
    document.querySelectorAll<HTMLButtonElement>('.tab').forEach(b => {
      b.classList.toggle('on', b.dataset.id === id);
      b.setAttribute('aria-current', b.dataset.id === id ? 'page' : 'false');
    });
    const root = document.getElementById('page') as HTMLElement;
    root.textContent = '';
    const leaf = page(this, entry);
    root.append(leaf);
    const life = leaf.querySelector<HTMLElement>('.bar i');
    if (life) requestAnimationFrame(() => { life.style.width = '100%'; });
  }
}

bootPage(ManuscriptScene);
