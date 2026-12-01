// Chapter 1, the Valley: from the Cauldron to the moor. Three stages (the third has fog) and, in the fourth, the Chimera boss.
// For a new stage: add an object to `stages` (the numbering follows the order of the chapters in index.ts).
import { CHEST_COMMON, CHEST_RICH } from '../chests';
import type { ChapterSpec } from '../types';

export const VALLEY: ChapterSpec = {
  id: 'vale',
  name: 'O VALE',
  place: 'Vale das Fórmulas',
  grouped: true,
  stages: [
    {
      kind: 'lab', name: 'O CHAMADO', place: 'Laboratório do Caldeirão',
      story: 'O laboratório do mestre agora é de Belladona, e as gemas que fixam as transformações estão trancadas nos caixotes. Foi aqui que o mestre me ensinou a medir o fogo, antes de partir sem dizer para onde. Lá fora, o vale passa fome, e eu como da mesma sopa que todos. Frei Anselmo sabe quem eu sou: só me conta se eu for ouvir.',
      chest: CHEST_COMMON, time: 100000, blockChance: 0.7, door: true, theme: 'stone', block: 'wood', track: 'alambique',
      // the Cauldron salamander is friendly: it warms Roo once, if Roo comes close
      enemies: [{ kind: 'frog', start: 2, max: 5, every: 8 }, { kind: 'salamander', start: 1, max: 1 }],
    },
    {
      kind: 'crypt', name: 'O CAMINHO', place: 'Salão dos Ecos',
      story: 'Ecos de experimentos antigos. Entre as colunas, as páginas do mestre ainda falam.',
      chest: CHEST_RICH, tip: 'Poção de Água apaga poções de Fogo. Fantasmas atravessam paredes.',
      time: 100000, blockChance: 0.6, door: true, theme: 'crypt', block: 'salt', track: 'ecos',
      enemies: [{ kind: 'ghost', start: 2, max: 4, every: 10 }, { kind: 'frog', start: 1, max: 1, chase: true }],
    },
    {
      kind: 'crypt', name: 'A NÉVOA', place: 'Charneca do Vale',
      story: 'Uma névoa baixa cobre a charneca, onde o trigo apodreceu em pé. Nas casas da beira, a febre deixou famílias acamadas e viúvas e órfãos sem ninguém. Só se vê o que está por perto.',
      chest: CHEST_RICH, tip: 'Na névoa só se vê o que está perto. Os fantasmas chegam sem aviso: ande devagar.',
      time: 110000, blockChance: 0.55, door: true, theme: 'stone', block: 'moss', track: 'ecos', fog: { radius: 3 },
      enemies: [{ kind: 'ghost', start: 2, max: 3, every: 9 }, { kind: 'frog', start: 1, max: 1, every: 12, chase: true }, { kind: 'slime', start: 1, max: 2, every: 14 }],
    },
    {
      kind: 'boss', boss: 'chimera', name: 'O POÇO', place: 'Poço de Prata',
      story: 'No fim da charneca, uma poça de prata respira. Dizem que o mestre derramou ali o que não soube guardar.',
      chest: CHEST_RICH, tip: 'Quimera: a água escorre por ela; a Poção de Terra a prende.',
      time: 120000, blockChance: 0.4, door: false, theme: 'stone', block: 'barrel', track: 'duelo',
      enemies: [],
    },
  ],
};
