// Each boss's metadata (pure, without the controller): profile, sprite, where it spawns, what happens on beating it
// in the campaign and its Arena card. It is the ONLY list of bosses: the textures, the Arena, the sprite catalog and the
// scene read from here. For a new boss, see docs/16-guia-de-extensao.md. TypeScript enforces it: the `Record<BossId, ...>`
// does not compile while an entry for a `BossId` id (stages/types.ts) is missing.
// The behavior (abilities) lives in the controller, wired in registry.ts.
import type Phaser from 'phaser';
import { drawChimeraTextures } from '../../../textures/chimera';
import { drawLionTextures } from '../../../textures/greenLion';
import { drawMandrakeTextures } from '../../../textures/mandrake';
import { drawOuroborosTextures } from '../../../textures/ouroboros';
import { drawWitchTextures } from '../../../textures/witch';
import type { BlockStyle } from '../../stages/blockStyles';
import type { BossId, StageTheme } from '../../stages/types';
import { BELLADONA_CARDS, CHIMERA_CARDS, LION_CARDS, MANDRAKE_CARDS, OUROBOROS_CARDS, type StoryCard } from '../../story';
import type { EntityId } from '../profiles';

export interface BossDef {
  id: BossId;
  profile: EntityId; // its row in PROFILES (life, weakness, immunity)
  /** The sprites: `${prefix}_idle_0/1`, `_cast`, `_hurt`, `_talk_0/1`, `_defeat`. */
  sprite: { prefix: string; draw: (g: Phaser.GameObjects.Graphics, tile: number) => void };
  spawn: 'top' | 'bottom'; // the corner where it spawns (the surrounding tiles stay free)
  /** In the campaign: 'next' moves on to the next stage after the farewell; 'gate' opens the gate (the last boss). */
  after: 'next' | 'gate';
  farewell: StoryCard[]; // the farewell in cards (empty while the boss is not in the campaign)
  /** The Training Arena card. */
  arena: { name: string; place: string; tip: string; theme: StageTheme; block: BlockStyle };
}

export const BOSS_DEFS: Record<BossId, BossDef> = {
  chimera: {
    id: 'chimera', profile: 'chimera',
    sprite: { prefix: 'chimera', draw: drawChimeraTextures },
    spawn: 'bottom', after: 'next', farewell: CHIMERA_CARDS,
    arena: {
      name: 'Quimera de Mercúrio', place: 'Poço de Prata, fim do Vale',
      tip: 'A água escorre por ela. A Poção de Terra a prende.', theme: 'stone', block: 'barrel',
    },
  },
  belladonna: {
    id: 'belladonna', profile: 'belladonna',
    sprite: { prefix: 'witch', draw: drawWitchTextures },
    spawn: 'bottom', after: 'next', farewell: BELLADONA_CARDS,
    arena: {
      name: 'Belladona', place: 'Torre de Belladona',
      tip: 'Fogo e ar a ferem muito. Todo golpe avisa no chão.', theme: 'stone', block: 'scroll',
    },
  },
  mandrake: {
    id: 'mandrake', profile: 'mandrake',
    sprite: { prefix: 'mandrake', draw: drawMandrakeTextures },
    spawn: 'top', after: 'gate', farewell: MANDRAKE_CARDS,
    arena: {
      name: 'Mandrágora', place: 'Jardim do Mosteiro',
      tip: 'O fogo a fere muito; terra e água quase nada.', theme: 'garden', block: 'garden',
    },
  },
  ouroboros: {
    id: 'ouroboros', profile: 'ouroboros',
    sprite: { prefix: 'ouro', draw: drawOuroborosTextures },
    spawn: 'bottom', after: 'next', farewell: OUROBOROS_CARDS,
    arena: {
      name: 'Ouroboros', place: 'Cúpula do Observatório',
      tip: 'A fraqueza gira a cada ciclo: o brilho em volta dele mostra o elemento que o fere agora. O oposto ele devora.', theme: 'observatory', block: 'brick',
    },
  },
  lion: {
    id: 'lion', profile: 'lion',
    sprite: { prefix: 'lion', draw: drawLionTextures },
    spawn: 'bottom', after: 'next', farewell: LION_CARDS,
    arena: {
      name: 'Leão Verde', place: 'Biblioteca Proibida',
      tip: 'Imune à terra; o ar o fere muito. O ácido dissolve as suas poções.', theme: 'crypt', block: 'books',
    },
  },
};

export const BOSS_IDS = Object.keys(BOSS_DEFS) as BossId[];

/** The boss's still texture (for cards and thumbnails). */
export function bossIdleTexture(id: BossId): string {
  return `${BOSS_DEFS[id].sprite.prefix}_idle_0`;
}
