import { describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import { BELLADONA_CARDS, CAULDRON_LINES, ENDING_CARDS, OUROBOROS_CARDS, PASSAGE_CARDS } from '../src/game/story';
import { LAST_STAGE, stageDef } from '../src/game/stages/index';

const text = (cards: ReadonlyArray<{ text: string }>): string => cards.map(c => c.text).join(' ').toLowerCase();

// The loose threads the story opens and the ending needs to close (docs/12-historia.md, "O desfecho").
describe('the ending of the story', () => {
  it('Roo has a personal reason to leave: the soup Roo eats, the home taken over and the night Roo does not know', () => {
    const card = indexHtml.toLowerCase();
    expect(card).toContain('sopa do mosteiro');
    expect(card).toContain('tomou o teu laboratório');
    expect(card).toContain('uma noite que tu não conheces');
    expect(stageDef(1).story.toLowerCase()).toContain('anselmo sabe quem eu sou');
  });

  it('Belladonna does not just lose: the trauma appears in the defeat and she comes back to the gate, with something to do', () => {
    expect(text(BELLADONA_CARDS)).toContain('minha mãe ardeu três noites');
    expect(text(BELLADONA_CARDS)).toContain('não sei o que faço');
    const fim = ENDING_CARDS.filter(c => c.speaker === 'Belladona');
    expect(fim.length).toBeGreaterThanOrEqual(2);
    expect(text(ENDING_CARDS)).toContain('eu sei destilar a febre');
    expect(text(ENDING_CARDS)).toContain('então fica');
  });

  it('hunger gets an honest answer: no miracle, granaries opened, seed shared and "deu para todos"', () => {
    const t = text(ENDING_CARDS);
    expect(t).toContain('nenhuma poção a venceu');
    expect(t).toContain('celeiros do vale se abriram');
    expect(t).toContain('semente foi repartida');
    expect(t).toContain('deu para todos');
  });

  it('the fever and the dead: the disease recedes, not everyone is saved and those who died are remembered by name', () => {
    const t = text(ENDING_CARDS);
    expect(t).toContain('a febre recuou');
    expect(t).toContain('nem todos foram salvos');
    expect(t).toContain('lembrados pelo nome');
  });

  it('the master gets closure: the last page answers the question ("não foi prova, foi dádiva") and the candle stays in the window', () => {
    expect(text(OUROBOROS_CARDS)).toContain('não foi prova. foi dádiva');
    expect(text(ENDING_CARDS)).toContain('do mestre não houve notícia');
    expect(text(ENDING_CARDS)).toContain('uma vela na janela');
    expect(CAULDRON_LINES.join(' ').toLowerCase()).toContain('uma vela ficou acesa na janela');
  });

  it('Roo says what was learned, and the final scene shows the Cauldron making soup for many', () => {
    const roo = ENDING_CARDS.filter(c => c.speaker === 'Roo').map(c => c.text.toLowerCase()).join(' ');
    expect(roo).toContain('não nasci para provar nada');
    expect(roo).toContain('ao lado de quem tem fome');
    const scene = CAULDRON_LINES.join(' ').toLowerCase();
    expect(scene).toContain('sopa');
    expect(scene).toContain('muitas mãos');
    expect(scene).toContain('dádiva');
  });

  it('the last line of the final scene stays the same (the bubble rises with it)', () => {
    expect(CAULDRON_LINES[CAULDRON_LINES.length - 1]).toBe('Por enquanto, bastava mexer a poção, devagar.');
  });

  it('nothing in the ending puts a cross on an object or token (content rule)', () => {
    expect(text(ENDING_CARDS)).not.toMatch(/\bcruz\b/);
  });
});

// The game message (docs/12-historia.md): the true gospel is dedicating one's life to Jesus and serving the poorest,
// the widows and the orphans, as Belladonna comes to do. Said briefly, in each part, without lecturing and without verses.
describe('the game message is in every part of the story', () => {
  const chapters = [1, 5, 9, 13, 17, 20].map(n => stageDef(n).story.toLowerCase());
  const geral = [
    indexHtml,
    ...ENDING_CARDS.map(c => c.text),
    ...Object.values(PASSAGE_CARDS).flat().map(c => c.text),
    ...Array.from({ length: LAST_STAGE }, (_, i) => stageDef(i + 1).story),
  ].join(' ').toLowerCase();

  it('Jesus, the poor, the widows and the orphans appear in the letter, the passages, the stages and the ending', () => {
    for (const word of ['jesus', 'pobres', 'viúvas', 'órfãos']) expect(geral).toContain(word);
    expect(text(ENDING_CARDS)).toContain('jesus');
    expect(text(ENDING_CARDS)).toContain('viúvas');
    expect(text(ENDING_CARDS)).toContain('órfãos');
    expect(text(Object.values(PASSAGE_CARDS).flat())).toContain('jesus');
  });

  it('Belladonna is the example: the ending shows her caring for those left behind', () => {
    expect(text(ENDING_CARDS)).toMatch(/belladona[^.]*(viúvas|órfãos)|(viúvas|órfãos)[^.]*belladona/);
  });

  it('no game text cites a chapter and verse reference', () => {
    const all = [geral, ...chapters].join(' ');
    expect(all).not.toMatch(/\b(mt|mc|lc|jo|at|sl|is|ecl|rm|cor|gn|ex)\s?\d{1,3}\s?[,:.]\s?\d/i);
    expect(all).not.toMatch(/\b(evangelho|capítulo|versículo) (de|segundo) (mateus|marcos|lucas|joão)\b/);
  });
});
