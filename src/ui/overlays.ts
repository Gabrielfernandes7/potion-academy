// Full-screen DOM overlays: pause and game over.
import { byId, setShown } from './dom';

export interface GameOverData {
  won: boolean;
  gems: number;
  hp: number;
  maxHp: number;
  blocksDestroyed: number;
  timeLeft: number;
  stage: number;
  cause?: string; // defeat: what brought Roo down (e.g. "uma explosão de fogo")
  tip?: string; // and how to avoid it
  arenaBoss?: string; // Arena training fight: the boss's name (changes the title and the numbers)
}

export function setPauseVisible(visible: boolean): void {
  setShown('pause-overlay', visible);
}

function tile(label: string, value: string): string {
  return `<div class="result-tile"><span class="label">${label}</span><b class="value">${value}</b></div>`;
}

// Ambient lines under the game over title: a bit of warmth, either way (pure: the roll comes from outside).
export const FLAVOR_LOSE: readonly string[] = [
  'O fogo se apagou, mas a brasa ainda guarda calor.',
  'Toda fórmula pede paciência. Respire e tente outra vez.',
  'O mestre também errava as proporções.',
  'A Roo sacode a capa e pega outro frasco.',
];
export const FLAVOR_WIN: readonly string[] = [
  'O caldeirão borbulha, contente.',
  'Uma vela acesa a mais na janela do mosteiro.',
  'Bem feito. O pão de amanhã agradece.',
];
export const FLAVOR_ARENA: readonly string[] = [
  'Treino é só treino: a lição fica.',
  'O manuscrito ganha mais uma anotação.',
];

export function pickFlavor(list: readonly string[], roll: number = Math.random()): string {
  return list[Math.min(list.length - 1, Math.floor(roll * list.length))];
}

export function showGameOver(d: GameOverData): void {
  const title = byId('go-title');
  const arena = d.arenaBoss !== undefined;
  title.textContent = arena ? (d.won ? 'ARENA VENCIDA' : 'DERROTA NA ARENA') : d.won ? 'JORNADA CUMPRIDA' : 'GAME OVER';
  const tipEl = byId('go-tip');
  tipEl.hidden = d.won || !d.tip;
  if (!tipEl.hidden) tipEl.textContent = `Caiu por ${d.cause ?? 'um golpe'}. ${d.tip}`;
  const story = byId('go-story');
  story.hidden = !d.won || arena;
  title.className = d.won ? 'win' : 'lose';
  byId('go-flavor').textContent = pickFlavor(arena ? FLAVOR_ARENA : d.won ? FLAVOR_WIN : FLAVOR_LOSE);
  byId('go-stats').innerHTML = (arena
    ? [
      tile('CHEFE', d.arenaBoss as string),
      tile('VIDA', `${d.hp}/${d.maxHp}`),
      tile('BLOCOS', String(d.blocksDestroyed)),
      tile('TEMPO', `${Math.ceil(d.timeLeft / 1000)} s`),
    ]
    : [
      tile('GEMAS', String(d.gems)),
      tile('VIDA', `${d.hp}/${d.maxHp}`),
      tile('BLOCOS', String(d.blocksDestroyed)),
      tile('TEMPO', `${Math.ceil(d.timeLeft / 1000)} s`),
      tile('FASE', String(d.stage)),
    ]).join('');
  setShown('gameover-overlay', true);
}

export function hideGameOver(): void {
  setShown('gameover-overlay', false);
}

export interface DuelResultData {
  winner: string | null; // winner's name; null = draw
  reason: 'ko' | 'time' | 'draw';
  a: { name: string; hp: number; maxHp: number };
  b: { name: string; hp: number; maxHp: number };
  timeLeft: number;
}

const DUEL_REASON: Record<DuelResultData['reason'], string> = {
  ko: 'NOCAUTE',
  time: 'NO TEMPO: MAIS VIDA',
  draw: 'VIDA IGUAL',
};

/** The result of an Arena boss duel (uses the same window as game over). */
export function showDuelResult(d: DuelResultData): void {
  const title = byId('go-title');
  title.textContent = d.winner ? `${d.winner.toUpperCase()} VENCEU` : 'EMPATE';
  title.className = 'win';
  byId('go-story').hidden = true;
  byId('go-flavor').textContent = pickFlavor(FLAVOR_ARENA);
  byId('go-stats').innerHTML = [
    tile(d.a.name.toUpperCase(), `${d.a.hp}/${d.a.maxHp}`),
    tile(d.b.name.toUpperCase(), `${d.b.hp}/${d.b.maxHp}`),
    tile('RESULTADO', DUEL_REASON[d.reason]),
    tile('TEMPO', `${Math.ceil(d.timeLeft / 1000)} s`),
  ].join('');
  setShown('gameover-overlay', true);
}
