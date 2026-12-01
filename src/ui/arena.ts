// Training Arena: a DOM window opened from the menu, with one card per boss (game/arena.ts). Each card shows the
// drawing, life, weakness and immunity (from the character table) and leads to the fight. The wins are saved.
import { ELEMENTS, ElementId } from '../config';
import { ARENA_BOSSES, isArenaUnlocked } from '../game/arena';
import { validDuel } from '../game/duel';
import type { BossId } from '../game/stages/types';
import type { FormId } from '../game/forms/types';
import { PROFILES } from '../game/entities/profiles';
import { startArena, textureDataUrl } from '../game/launcher';
import { arenaWins, isStageCompleted } from '../storage';
import { byId, isShown, setShown } from './dom';
import { ROUGH_FILTER, elementIconSvg } from './elementIcons';

function chips(label: string, list: readonly ElementId[]): HTMLElement {
  const row = document.createElement('div');
  row.className = 'arena-row';
  const name = document.createElement('span');
  name.className = 'arena-label';
  name.textContent = label;
  row.append(name);
  if (list.length === 0) {
    const none = document.createElement('span');
    none.className = 'arena-none';
    none.textContent = 'nenhuma';
    row.append(none);
  }
  for (const e of list) {
    const c = document.createElement('span');
    c.className = 'arena-chip';
    c.innerHTML = elementIconSvg(e, 22);
    c.append(document.createTextNode(ELEMENTS[e].name));
    row.append(c);
  }
  return row;
}

function renderCards(): void {
  const grid = byId('arena-grid');
  grid.textContent = '';
  const wins = arenaWins();
  for (const b of ARENA_BOSSES) {
    const p = PROFILES[b.profile];
    const card = document.createElement('article');
    card.className = 'arena-card';

    const head = document.createElement('div');
    head.className = 'arena-head';
    const img = document.createElement('img');
    img.className = 'arena-sprite';
    img.alt = '';
    img.width = 80;
    img.height = 100;
    const url = textureDataUrl(b.sprite);
    if (url) img.src = url;
    const title = document.createElement('div');
    const h = document.createElement('h3');
    h.textContent = b.name;
    const place = document.createElement('p');
    place.className = 'arena-place';
    place.textContent = b.place;
    title.append(h, place);
    if (wins.includes(b.id)) {
      const done = document.createElement('span');
      done.className = 'arena-won';
      done.textContent = 'VENCIDO';
      title.append(done);
    }
    head.append(img, title);

    const life = document.createElement('p');
    life.className = 'arena-life';
    life.textContent = `Vida: ${p.maxHp} pontos`;
    const tip = document.createElement('p');
    tip.className = 'arena-tip';
    tip.textContent = b.tip;
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'big-btn';
    go.textContent = 'TREINAR';
    go.onclick = () => {
      const form = (byId('arena-form-select') as HTMLSelectElement).value as FormId | '';
      closeArena();
      void startArena(b.id, undefined, form || undefined);
    };

    card.append(head, life, chips('Fraqueza', p.weak), chips('Imune', p.immune), tip, go);
    grid.append(card);
  }
}

// The boss duel: two selectors and the button. The second starts on the boss after the first.
function fillDuel(): void {
  const a = byId('duel-a') as HTMLSelectElement;
  const b = byId('duel-b') as HTMLSelectElement;
  if (a.options.length === 0) {
    for (const sel of [a, b]) for (const boss of ARENA_BOSSES) sel.add(new Option(boss.name, boss.id));
    b.selectedIndex = Math.min(1, ARENA_BOSSES.length - 1);
  }
  const go = byId('duel-go') as HTMLButtonElement;
  const sync = (): void => {
    const ok = validDuel(a.value as BossId, b.value as BossId);
    go.disabled = !ok;
    go.title = ok ? '' : 'Escolha dois chefes diferentes';
  };
  a.onchange = sync;
  b.onchange = sync;
  go.onclick = () => { closeArena(); void startArena(a.value as BossId, b.value as BossId); };
  sync();
}

export function openArena(): void {
  if (!isArenaUnlocked(isStageCompleted)) return;
  if (!document.getElementById('rough')) document.body.insertAdjacentHTML('afterbegin', ROUGH_FILTER); // icon ink
  renderCards();
  fillDuel();
  // the options (transformation and duel) start open only on tall screens; on short screens the boss cards take priority
  const tall = window.innerHeight >= 900;
  for (const id of ['arena-form', 'arena-duel']) (byId(id) as HTMLDetailsElement).open = tall;
  setShown('arena-overlay', true);
  (byId('arena-grid').querySelector('button') as HTMLElement | null)?.focus();
}

export function closeArena(): void {
  setShown('arena-overlay', false);
}

export function isArenaOpen(): boolean {
  return isShown('arena-overlay');
}

export function bindArena(): void {
  byId('arena-close').onclick = closeArena;
  byId('arena-overlay').addEventListener('keydown', e => { if (e.key === 'Escape') closeArena(); });
}
