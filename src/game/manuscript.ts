// The Alchemist's Manuscript: one page per character, as a card (pure, testable).
// The numbers (life, strength, weakness) come from the character table (game/entities/profiles.ts), so
// they never diverge from the game; only the texts and when the page is revealed live here. The screen lives in manuscript.ts.
import { ELEMENTS, ElementId } from '../config';
import { type DamageProfile, multiplierFor } from './entities/damage';
import { PROFILES, type EntityId } from './entities/profiles';
import type { SectionId } from './voynich';
import { profileOf, type FormId } from './forms';

export type ManuscriptGroup = 'heroi' | 'aliado' | 'inimigo' | 'chefe';

export interface ManuscriptSkill { name: string; text: string }

export interface ManuscriptEntry {
  id: string;
  name: string;
  title: string; // linha curta sob o nome
  group: ManuscriptGroup;
  section: SectionId; // codex section where the page "was written" (see game/voynich.ts)
  profile?: EntityId; // characters who fight; Anselmo has none
  directProfile?: DamageProfile; // profile that is not in the character table (transformed Roo)
  form?: FormId; // the page is about a Roo transformation (the contract test requires one page per form)
  arenaId?: string; // the boss's Arena id (BossId), if it fights there: beating it opens the page
  sealed?: boolean; // only opens after beating the boss in the Arena (its chapter is still sealed)
  sprite: { frames: readonly string[]; zoom: number; ms?: number }; // game textures; ms = time between frames
  seenIn: string; // where it appears
  stage: number; // stage in which the page is revealed (the page opens when that stage is reached)
  abilities: readonly ManuscriptSkill[];
  note: string; // the alchemist's note, in the first person
}

export const GROUPS: Record<ManuscriptGroup, string> = {
  heroi: 'Alquimista',
  aliado: 'Aliado',
  inimigo: 'Criaturas',
  chefe: 'Chefes',
};

export const MANUSCRIPT: readonly ManuscriptEntry[] = [
  {
    id: 'roo', name: 'Roo', title: 'Bruxo-cachorro, aprendiz do Caldeirão', group: 'heroi', profile: 'roo',
    section: 'farmaceutica',
    sprite: { frames: ['roo_down_0', 'roo_down_1', 'roo_down_2', 'roo_down_3'], zoom: 5 },
    seenIn: 'Laboratório do Caldeirão', stage: 1,
    abilities: [
      { name: 'Colocar poção', text: 'Põe um frasco no chão. Cada poção tem o seu elemento, alcance e tempo.' },
      { name: 'Explodir poções de ar', text: 'Com a tecla D, detona de longe os frascos de ar, no instante em que escolher.' },
      { name: 'Trocar de frasco', text: 'Alterna entre as poções que a Roo já aprendeu (teclas 1 a 4).' },
    ],
    note: 'Aprendi cedo que as minhas próprias poções também queimam. O fogo me fere mais que qualquer outra coisa; a água, quase nada. Sigo cada passo com cuidado.',
  },
  {
    id: 'roo-fire', name: 'Roo Fire', title: 'A chama que a alquimista veste', group: 'heroi', directProfile: profileOf('fire', 4),
    form: 'fire',
    section: 'farmaceutica',
    sprite: { frames: Array.from({ length: 8 }, (_, t) => `roo_fire_4_down_0_${t}`), zoom: 5, ms: 110 },
    seenIn: 'Com a poção de fogo na mão, com a tecla T', stage: 1,
    abilities: [
      { name: 'Transformação (T)', text: 'Dura 20 s e esfria em 4 degraus, e a capa, o chapéu e as orelhas voltam ao normal aos poucos. Depois, 25 s de espera.' },
      { name: 'Só a chama', text: 'Enquanto a forma durar, só a Poção de Fogo funciona: as outras poções não respondem à chama.' },
      { name: 'Poções de fogo +50%', text: 'No auge, a Poção de Fogo de 4 tira 6. O bônus cai a cada degrau e só vale para as poções dela.' },
      { name: 'Brasas', text: 'A explosão de fogo deixa brasas no chão. Queimam inimigos comuns; chefes são imunes. Uma explosão de água as apaga.' },
      { name: 'Labareda (X)', text: 'Um jato de fogo de 3 casas à frente. Custa 2 s da transformação e tem 3,5 s de espera.' },
      { name: 'Onda de brasas (C)', text: 'Uma explosão de fogo num losango de 2 casas em volta da Roo (sem a casa dela): fere o que estiver nele e deixa brasas. É a saída de quem foi cercado. Custa 2 s da forma, espera 5 s.' },
      { name: 'Luz de chama', text: 'Na névoa, enxerga até 2 casas a mais, e a visão volta ao normal conforme a chama esfria.' },
    ],
    note: 'A chama cobra o preço de qualquer fogo: resisto às minhas próprias poções, mas a água me apaga de uma vez. Não dura mais que vinte respirações; uso cada uma, e nenhuma poção de água.',
  },
  {
    id: 'roo-aqua', name: 'Roo Água', title: 'A água que a alquimista veste', group: 'heroi', directProfile: profileOf('water', 4),
    form: 'water',
    section: 'balneologica',
    sprite: { frames: Array.from({ length: 8 }, (_, t) => `roo_water_4_down_0_${t}`), zoom: 5, ms: 110 },
    seenIn: 'Com a poção de água na mão, com a tecla T (aprendida na fase 2, O Caminho)', stage: 2,
    abilities: [
      { name: 'Transformação (T)', text: 'Dura 20 s e esfria em 4 degraus: as bolhas vão se desfazendo e a capa volta ao normal. Depois, 25 s de espera. Transforma com a poção de água na mão. Aprendida no meio do Salão dos Ecos, depois de três golpes da Poção de Água.' },
      { name: 'Imune à água', text: 'No auge, a água não a machuca: nem a maré, nem os sapos de água (o contato continua doendo). O fogo segue sendo a fraqueza.' }, { name: 'Só a água', text: 'Enquanto a forma durar, só a Poção de Água funciona: as outras poções não respondem à forma.' },
      { name: 'Poções de água +50%', text: 'No auge, a Poção de Água ganha metade a mais de dano. O bônus cai a cada degrau.' },
      { name: 'Poça (C)', text: 'A água se espalha numa área de 3x3, duas casas à frente, por até 4 s. Quem pisa nela anda a menos da metade da velocidade; as brasas se apagam e as poções de fogo se desfazem em vapor. Custa 2 s da forma, espera 5 s.' },
      { name: 'Bolha de sabão (X)', text: 'Sopra uma bolha que flutua até 4 casas. Se alcança um inimigo comum, o prende dentro dela até estourar. Chefes são imunes. Custa 2 s da forma.' },
    ],
    note: 'A água me reconhece e não me machuca. Gosto de soprar bolhas: elas prendem o que não precisa ser ferido. O fogo, esse, continua sendo o meu ponto fraco.',
  },
  {
    id: 'roo-terra', name: 'Roo Terra', title: 'O sal que a alquimista veste', group: 'heroi', directProfile: profileOf('earth', 4),
    form: 'earth',
    section: 'herbaria',
    sprite: { frames: Array.from({ length: 8 }, (_, t) => `roo_earth_4_down_0_${t}`), zoom: 5, ms: 110 },
    seenIn: 'Com a poção de terra na mão, com a tecla T (aprendida ao chegar ao Poço, fase 4)', stage: 4,
    abilities: [
      { name: 'Transformação (T)', text: 'Dura 20 s e esfria em 4 degraus: o sal vai caindo e a capa volta ao normal. Depois, 25 s de espera. Transforma com a poção de terra na mão. Vem como lição antes da Quimera, que a terra prende.' },
      { name: 'Imune à terra', text: 'No auge, a terra não a machuca: as flores do mal não conseguem chicoteá-la. O ar é a fraqueza.' },
      { name: 'O peso', text: 'Transformada, anda 20% mais devagar. É o preço de ficar firme.' },
      { name: 'Só a terra', text: 'Enquanto a forma durar, só a Poção de Terra funciona: as outras poções não respondem à forma.' },
      { name: 'Poções de terra +50%', text: 'No auge, a Poção de Terra ganha metade a mais de dano. O bônus cai a cada degrau.' },
      { name: 'Muro de sal (X)', text: 'Levanta três casas de sal à frente, de lado a lado, por até 4 s. Inimigos comuns não passam (fantasmas atravessam) e nenhuma poção cabe em cima. Custa 2 s da forma, espera 4 s.' },
      { name: 'Raiz (C)', text: 'Afunda e viaja por baixo da terra (invulnerável, por baixo de paredes, caixotes e inimigos) e nasce na casa livre mais distante de uma linha de 4 casas. Ao brotar, a terra racha nas casas ao redor e fere o que estiver nelas. Custa 2 s da forma, espera 5 s.' },
    ],
    note: 'O sal fixa o que o fogo separou. Fico pesada e firme, como quem decide ficar; e o vento, que não tem peso nenhum, é o único que me move do lugar.',
  },
  {
    id: 'roo-ar', name: 'Roo Ar', title: 'O vento que a alquimista veste', group: 'heroi', directProfile: profileOf('air', 4),
    form: 'air',
    section: 'astronomica',
    sprite: { frames: Array.from({ length: 8 }, (_, t) => `roo_air_4_down_0_${t}`), zoom: 5, ms: 110 },
    seenIn: 'Com a poção de ar na mão, com a tecla T (aprendida na Escadaria da Torre, fase 5)', stage: 5,
    abilities: [
      { name: 'Transformação (T)', text: 'Dura 20 s e esfria em 4 degraus: os fios de vento vão se desfazendo e a capa volta ao normal. Depois, 25 s de espera. Transforma com a poção de ar na mão. Aprendida no meio da Escadaria, depois de três golpes da Poção de Ar.' },
      { name: 'Resiste ao ar', text: 'No auge, o ar a fere menos. A terra é a fraqueza.' },
      { name: 'A leveza', text: 'Transformada, anda 20% mais rápido. O preço é a fraqueza à terra.' },
      { name: 'A visão de cima', text: 'A névoa não a esconde: vê a grade inteira.' },
      { name: 'Só o ar', text: 'Enquanto a forma durar, só a Poção de Ar funciona: as outras poções não respondem à forma.' },
      { name: 'Poções de ar +50%', text: 'No auge, a Poção de Ar ganha metade a mais de dano. O bônus cai a cada degrau.' },
      { name: 'Sopro (X)', text: 'Um vento em linha de 4 casas empurra 2 casas para a frente (1 nos degraus baixos) os inimigos comuns, que ficam atordoados, e as poções do chão, que deslizam. Flores e chefes não saem do lugar. Apaga as brasas. Custa 2 s da forma, espera 3,5 s.' },
      { name: 'Salto de vento (C)', text: 'Um pulo de até 3 casas, por cima de inimigos, poções e muros de sal, invulnerável durante o pulo. Não atravessa parede nem caixote. Custa 1,5 s da forma, espera 2,5 s.' },
    ],
    note: 'De cima se vê tudo, e é por isso que o ar tenta: dá vontade de nunca descer. Aprendi a soprar o que me atrapalha, a saltar o que não vale a briga e a lembrar que o pão está no chão.',
  },
  {
    id: 'mestre', name: 'O mestre', title: 'Quem me ensinou a medir o fogo', group: 'aliado',
    section: 'balneologica',
    sprite: { frames: ['mestre_sombra_0', 'mestre_sombra_1', 'mestre_sombra_2', 'mestre_sombra_3'], zoom: 6, ms: 420 },
    seenIn: 'Nas páginas que ele deixou, a partir do Salão dos Ecos', stage: 2,
    abilities: [
      { name: 'As quatro lições', text: 'Ensinou a medir o fogo, ouvir a água, respeitar a terra e desconfiar do ar. Cada lição virou uma forma que aprendi a vestir: Roo Fire, Roo Água, Roo Terra e Roo Ar.' },
      { name: 'A busca', text: 'Procurava a pedra filosofal não por ouro, mas por um remédio de tudo e por um pão sem escassez. Já tinha perdido alguém numa epidemia antiga.' },
      { name: 'O medo', text: 'Depois da noite da bolha, a busca ganhou um segundo motivo: o medo de que uma bolha estoure. Não me deixou rastro, só páginas riscadas.' },
    ],
    note: 'Não aparece: só a letra, a lanterna e a voz. Escreveu "a matéria responde ao que não sabemos pedir" e riscou. Tenho a impressão de que a página riscada era a mais verdadeira.',
  },
  {
    id: 'anselmo', name: 'Frei Anselmo', title: 'Guardião do scriptorium de São Tomás', group: 'aliado',
    section: 'receitas',
    sprite: { frames: ['anselmo_front_0', 'anselmo_front_1'], zoom: 5 },
    seenIn: 'A carta, o portão do jardim e a confissão', stage: 1,
    abilities: [
      { name: 'Escrever cartas', text: 'Chamou a Roo com uma carta e um frasco vazio, sem dizer tudo o que sabia.' },
      { name: 'Guardar as escrituras', text: 'Cuida do scriptorium do Mosteiro de São Tomás e quer vê-las copiadas e lidas.' },
    ],
    note: 'Não luta. Foi confessor do mestre e não o deteve. Confio nele, mas anoto: ele sabe mais do que contou.',
  },
  {
    id: 'sapo', name: 'Sapo mago', title: 'Anfíbio de laboratório', group: 'inimigo', profile: 'frog',
    section: 'balneologica',
    sprite: { frames: ['enemy'], zoom: 6 },
    seenIn: 'Laboratório e jardim', stage: 1,
    abilities: [
      { name: 'Pulinhos', text: 'Anda sem rumo, de casa em casa. Não persegue ninguém.' },
      { name: 'Contato', text: 'Encostar nele machuca. Morre com poucas explosões.' },
    ],
    note: 'Vive do calor do caldeirão. O chapéu com estrela é só pose: não conjura nada. A terra o derruba de um golpe.',
  },
  {
    id: 'fantasma', name: 'Fantasma', title: 'Eco dos que estudaram demais', group: 'inimigo', profile: 'ghost',
    section: 'astronomica',
    sprite: { frames: ['enemy_ghost'], zoom: 6 },
    seenIn: 'Salão dos Ecos e Torre', stage: 2,
    abilities: [
      { name: 'Atravessar', text: 'Passa por muralhas, caixotes e poções. Dentro da pedra, a explosão não o alcança.' },
      { name: 'Flutuar', text: 'Um passo lento a cada 1,5 s. Não sai da sala e não persegue.' },
    ],
    note: 'A Poção de Terra passa por ele como por névoa. A água, porém, o desfaz: lembra as bênçãos que Anselmo fazia.',
  },
  {
    id: 'lanterna', name: 'Lanterna viva', title: 'Chama de lamparina que aprendeu a andar', group: 'inimigo', profile: 'lantern',
    section: 'farmaceutica',
    sprite: { frames: ['enemy_lantern'], zoom: 6 },
    seenIn: 'Estantes da Biblioteca e Pátio do Observatório', stage: 9,
    abilities: [
      { name: 'Patrulha', text: 'Anda em linha reta e volta quando bate numa parede ou num caixote. Não persegue.' },
      { name: 'Brilho', text: 'A chama balança e ilumina o chão em volta: dá para vê-la de longe, mesmo na penumbra.' },
      { name: 'Contato', text: 'Encostar nela machuca. A chama é pequena; o vidro, não. A água a apaga (APAGADA).' },
    ],
    note: 'São as lâmpadas que os copistas deixaram acesas, e que ainda procuram quem as apague. A água faz isso; o fogo, nunca.',
  },
  {
    id: 'relogio', name: 'Relógio de cobre', title: 'Autômato de ronda do Observatório', group: 'inimigo', profile: 'clock',
    section: 'astronomica',
    sprite: { frames: ['enemy_clock'], zoom: 6 },
    seenIn: 'Salão dos Relógios e Cúpula', stage: 14,
    abilities: [
      { name: 'Ronda', text: 'Anda sempre no mesmo ritmo, de ida e volta, em linha reta.' },
      { name: 'Dar corda', text: 'A cada volta completa (8 passos) trava por 2 s, de olhos fechados e com a chave de lado: é a hora de passar. Os passos de perto fazem tique.' },
    ],
    note: 'O tempo das colheitas não espera ninguém, e este autômato também não. Mas aprendi o compasso: a água o enferruja, a terra escorre por ele.',
  },
  {
    id: 'toupeira', name: 'Toupeira de sal', title: 'Habitante das lajes do Observatório', group: 'inimigo', profile: 'mole',
    section: 'herbaria',
    sprite: { frames: ['enemy_mole'], zoom: 6 },
    seenIn: 'Galeria das Cartas e Cúpula', stage: 15,
    abilities: [
      { name: 'Afundar', text: 'Depois de andar um tempo, some debaixo da terra por 1,4 s. Nada a alcança lá.' },
      { name: 'Rastro', text: 'Um monte de terra anda de onde ela afundou até onde vai sair: dá para seguir o caminho dela com os olhos.' },
      { name: 'Brotar', text: 'Deixa um monte com a borda clara na casa onde vai sair, a 2 ou 3 casas da Roo. O Muro de sal fecha o buraco. O ar a desentoca de vez (DESENTOCADA).' },
    ],
    note: 'Cava como eu cavo, na Roo Terra. Mas ela avisa o lugar antes de sair, e eu agradeço. O ar a tira do buraco; a terra, que ela é, não a fere.',
  },
  {
    id: 'coruja', name: 'Coruja do scriptorium', title: 'Guardiã das escrituras', group: 'inimigo', profile: 'owl',
    section: 'astronomica',
    sprite: { frames: ['enemy_owl'], zoom: 6 },
    seenIn: 'Scriptorium da Biblioteca e Galeria das Cartas', stage: 10,
    abilities: [
      { name: 'Voo', text: 'Voa por cima de paredes e caixotes, devagar, sem rumo.' },
      { name: 'Mergulho', text: 'A cada 6 s pia duas vezes, arregala os olhos e marca a casa onde você está com um círculo que encolhe e uma sombra que cresce no chão: ela vem de cima. 1 s depois, mergulha. Quem saiu da casa escapa.' },
    ],
    note: 'Vigia as escrituras, mas não ataca quem apenas lê. Só quem fica parado no círculo. O Salto de vento do ar é a esquiva dela; a terra a derruba.',
  },
  {
    id: 'gosma', name: 'Gosma de mercúrio', title: 'Prata viva que escapou do caldeirão', group: 'inimigo', profile: 'slime',
    section: 'balneologica',
    sprite: { frames: ['enemy_slime', 'enemy_slime_1'], zoom: 6, ms: 380 },
    seenIn: 'A Névoa, na charneca do Vale', stage: 3,
    abilities: [
      { name: 'Escorrer', text: 'Anda devagar, de casa em casa, deixando uma poça de prata. Não persegue.' },
      { name: 'Dividir', text: 'Quando leva fogo e sobrevive, parte-se em duas, cada uma com metade da vida que sobrou. No máximo seis ao mesmo tempo.' },
    ],
    note: 'O fogo a multiplica, e foi assim que aprendi: cada golpe errado deixava mais uma. A água passa por ela sem efeito; só a terra a prende e a desfaz.',
  },
  {
    id: 'sentinela', name: 'Sentinela de cera', title: 'Armadura de vela, guarda da Torre', group: 'inimigo', profile: 'sentinel',
    section: 'farmaceutica',
    sprite: { frames: ['enemy_sentinel', 'enemy_sentinel_1'], zoom: 6, ms: 420 },
    seenIn: 'Escadaria, Corredor e Antecâmara da Torre', stage: 5,
    abilities: [
      { name: 'Marcha', text: 'Anda em linha reta, devagar, e só vira quando bate numa parede ou num caixote.' },
      { name: 'Cera', text: 'Resiste à terra e aguenta muitos golpes. O fogo a derrete, e muito.' },
    ],
    note: 'Belladona fez a guarda das velas que sobraram dos selos. É lenta e previsível: basta ler o corredor. O fogo, que ela tanto teme, é o que resolve.',
  },
  {
    id: 'ratinho', name: 'Ratinho do celeiro', title: 'Fome em forma pequena', group: 'inimigo', profile: 'rat',
    section: 'herbaria',
    sprite: { frames: ['enemy_rat', 'enemy_rat_1'], zoom: 6, ms: 300 },
    seenIn: 'A Ponte e Os Muros, no caminho do mosteiro', stage: 18,
    abilities: [
      { name: 'Fugir', text: 'Foge da Roo quando ela chega a 3 casas. Não machuca ninguém.' },
      { name: 'Roubar', text: 'Corre até o item mais próximo no chão (menos as gemas) e o leva. Some pela parede depois de 3 s e o item some com ele.' },
      { name: 'Derrubar', text: 'Se for derrubado antes de fugir, devolve o que levava, no lugar onde caiu.' },
    ],
    note: 'Não é maldade: é fome. O celeiro trancado deixou migalhas, e ele só as quer. Um estouro de fogo o espanta; eu prefiro chegar antes dele.',
  },
  {
    id: 'salamandra', name: 'Salamandra do caldeirão', title: 'Lagartixa de brasa que dorme nas pedras quentes', group: 'aliado', profile: 'salamander',
    section: 'farmaceutica',
    sprite: { frames: ['enemy_salamander', 'enemy_salamander_1'], zoom: 6, ms: 500 },
    seenIn: 'O Laboratório do Caldeirão', stage: 1,
    abilities: [
      { name: 'Aquecer', text: 'Se a Roo chega perto dela, devolve 4 de vida, uma vez por fase.' },
      { name: 'Não machuca', text: 'Anda devagar entre as pedras quentes e não ataca ninguém. A água a apaga: cuidado com onde cai a Poção de Água.' },
    ],
    note: 'O Caldeirão sempre foi um lar, e ela o lembra. Passo perto dela quando preciso de um pouco de calor.',
  },
  {
    id: 'quimera', name: 'Quimera de Mercúrio', title: 'Prata viva derramada no poço', group: 'chefe', profile: 'chimera',
    arenaId: 'chimera',
    section: 'balneologica',
    sprite: { frames: ['chimera_idle_0', 'chimera_idle_1'], zoom: 5 },
    seenIn: 'Poço de Prata, fim do Vale', stage: 4,
    abilities: [
      { name: 'Cuspe', text: 'Um jato de prata em linha reta, até na diagonal, que passa pela sua casa. Furiosa, cospe em cruz.' },
      { name: 'Gotas de prata', text: 'Gotas caem uma depois da outra, a primeira onde você está. Furiosa, são cinco.' },
      { name: 'Escorrer', text: 'Vira poça, protegida, e ressurge perto de você com um respingo em cruz.' },
      { name: 'Onda (fúria)', text: 'Faixas de mercúrio varrem o campo. Uma linha fica seca, sempre ao seu alcance.' },
    ],
    note: 'Leão, bode e serpente num corpo só, como mandam os bestiários. Mas esta é de mercúrio: a água escorre por ela e só a terra a prende.',
  },
  {
    id: 'ouroboros', name: 'Ouroboros', title: 'A serpente do ciclo, no alto do Observatório', group: 'chefe', profile: 'ouroboros',
    arenaId: 'ouroboros',
    section: 'astronomica',
    sprite: { frames: ['ouro_idle_0', 'ouro_idle_1'], zoom: 5, ms: 450 },
    seenIn: 'A Cúpula do Observatório', stage: 16,
    abilities: [
      { name: 'O ciclo', text: 'A fraqueza gira a cada 9 s (6,5 s furioso): fogo, terra, água, ar. Um brilho em volta dele mostra o elemento da vez: 4 de dano. Os vizinhos no ciclo causam 1; o oposto, dois passos adiante, ele devora (nada). Ele veste o elemento da vez: os golpes dele são desse elemento.' },
      { name: 'Anéis', text: 'Dois anéis se abrem a partir dele, um depois do outro (raio 2 e raio 4). Só o anel machuca: dá para ficar dentro ou fora.' },
      { name: 'Mordida', text: 'Uma linha que passa pela sua casa. Furioso, em cruz.' },
      { name: 'O Ciclo (fúria)', text: 'O elemento vira de uma vez e quase o campo todo é atingido. As casas verdes são seguras.' },
    ],
    note: 'Não guarda nada: gira. O que acaba aqui começa de novo em outro lugar. Aprendi com ele a esperar a roda passar em vez de bater na hora errada. Cada elemento tem a sua vez.',
  },
  {
    id: 'leao', name: 'Leão Verde', title: 'Solvente universal, guardião da Biblioteca Proibida', group: 'chefe', profile: 'lion',
    arenaId: 'lion',
    section: 'astronomica',
    sprite: { frames: ['lion_idle_0', 'lion_idle_1'], zoom: 5 },
    seenIn: 'A Biblioteca Proibida, no Salão dos Acorrentados', stage: 12,
    abilities: [
      { name: 'Bote', text: 'Some e salta sobre a sua casa, com um abalo em cruz. Depois fica exposto e leva dano extra.' },
      { name: 'Dissolver', text: 'Um ácido verde corre pela linha da sua casa e dissolve as suas poções no caminho. Furioso, também pela coluna.' },
      { name: 'Rugido (fúria)', text: 'Atinge quase o campo todo. As casas verdes são seguras.' },
    ],
    note: 'Os manuscritos o mostram devorando o sol: o verde dissolve até o ouro. A terra, que é sal, ele já dissolveu. O ar, que nada dissolve, o queima.',
  },
  {
    id: 'belladona', name: 'Belladona', title: 'Alquimista rival, dona da Torre', group: 'chefe', profile: 'belladonna',
    arenaId: 'belladonna',
    section: 'herbaria',
    sprite: { frames: ['witch_idle_0', 'witch_idle_1'], zoom: 5 },
    seenIn: 'Torre de Belladona', stage: 8,
    abilities: [
      { name: 'Arremesso de Fogo', text: 'Joga uma poção na casa onde você está. Furiosa, joga duas seguidas.' },
      { name: 'Chuva de Gotas', text: 'Quatro gotas de água caem ao seu redor. Só na fúria.' },
      { name: 'Salto de Névoa', text: 'Some por um instante, protegida, e reaparece longe de você.' },
    ],
    note: 'Quer ler o que ficou escrito. Entendo o motivo. Todo golpe dela avisa no chão antes de cair: leio o aviso e me movo.',
  },
  {
    id: 'flor', name: 'Flor do mal', title: 'Sentinela das margens', group: 'inimigo', profile: 'flower',
    section: 'herbaria',
    sprite: { frames: ['enemy_flower'], zoom: 6 },
    seenIn: 'Ponte e jardim', stage: 18,
    abilities: [
      { name: 'Raiz', text: 'Fica fixa e bloqueia a casa. Não se mexe nem se multiplica.' },
      { name: 'Chicote', text: 'A cada 3,2 s avisa em rosa as quatro casas ao redor e, 0,8 s depois, chicoteia.' },
    ],
    note: 'A água só a alimenta: não adianta molhá-la. O fogo é o que a queima.',
  },
  {
    id: 'mandragora', name: 'Mandrágora', title: 'Feiticeira do jardim do mosteiro', group: 'chefe', profile: 'mandrake',
    arenaId: 'mandrake',
    section: 'herbaria',
    sprite: { frames: ['mandrake_idle_0', 'mandrake_idle_1'], zoom: 5 },
    seenIn: 'Jardim do Mosteiro', stage: 20,
    abilities: [
      { name: 'Raízes', text: 'Raízes sobem na linha e na coluna onde você está. Furiosa, em cruz.' },
      { name: 'Maré', text: 'Anéis de água se expandem um depois do outro. Uma faixa fica seca: o caminho seguro.' },
      { name: 'Cavar', text: 'Some no chão e ressurge onde você estava. Depois fica exposta e leva dano extra.' },
      { name: 'Grito e Brotos (fúria)', text: 'Um grito quase total, com casas verdes seguras, e flores do mal que nascem.' },
    ],
    note: 'Cuidava do jardim antes de haver mosteiro. Terra e água a sustentam; só o fogo a ameaça.',
  },
];

export function entryById(id: string): ManuscriptEntry | undefined {
  return MANUSCRIPT.find(e => e.id === id);
}

/**
 * The page opens when its stage has been reached (`reached` says whether the stage is unlocked on the map) or when its
 * boss has already been beaten in the Arena (`beaten`). Sealed pages (chapter still closed) only open through the Arena.
 */
export function isEntryOpen(
  entry: ManuscriptEntry, reached: (stage: number) => boolean, beaten: readonly string[] = [],
): boolean {
  if (beaten.includes(entry.arenaId ?? entry.id)) return true;
  if (entry.sealed) return false;
  return entry.stage <= 1 || reached(entry.stage);
}

export interface CardStats {
  attribute: { name: string; alchemy: string; symbol: string; element: ElementId };
  life: number;
  strength: { resists: ElementId[]; immune: ElementId[] };
  weakness: ElementId[];
  receives: Record<ElementId, number>; // damage multiplier by element (0 = immune)
}

const elementNames = (els: readonly ElementId[]): ElementId[] => [...els];

/** Attribute, life, strength and weakness of a character profile. */
export function cardStats(profile: DamageProfile): CardStats {
  const el = ELEMENTS[profile.element];
  return {
    attribute: { name: el.name, alchemy: el.alchemy, symbol: el.symbol, element: profile.element },
    life: profile.maxHp,
    strength: { resists: elementNames(profile.resist), immune: elementNames(profile.immune) },
    weakness: elementNames(profile.weak),
    receives: {
      fire: multiplierFor(profile, 'fire'), water: multiplierFor(profile, 'water'),
      earth: multiplierFor(profile, 'earth'), air: multiplierFor(profile, 'air'),
    },
  };
}

export function statsOf(entry: ManuscriptEntry): CardStats | null {
  if (entry.profile) return cardStats(PROFILES[entry.profile]);
  return entry.directProfile ? cardStats(entry.directProfile) : null;
}

/** Element text: "FOGO (Enxofre)". */
export function elementLabel(el: ElementId): string {
  return `${ELEMENTS[el].name} (${ELEMENTS[el].alchemy})`;
}
