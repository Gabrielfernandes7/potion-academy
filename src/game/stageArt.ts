// Which animated engraving from the Book of Roo opens each stage (pure, tested). Before each stage, the intro card shows the
// engraving of the place: the same art as the book (src/pages/bookScenes.ts) or one of the place scenes (src/pages/plates.ts).
// `variant` chooses, within a scene, which part of the place (the Library has four: shelves, scriptorium, vault and the
// Green Lion). The Arena and the duel have their own.
import type { BookSceneId } from './book';

export type PlateId = BookSceneId | 'poco' | 'torre' | 'biblioteca' | 'observatorio';

export interface StagePlate { plate: PlateId; variant: number }

/** The engraving of each campaign stage (1 to 20), in STAGES order. */
export const STAGE_PLATES: readonly StagePlate[] = [
  { plate: 'laboratorio', variant: 0 }, // 1 O Chamado
  { plate: 'bolha', variant: 0 }, //       2 The Path: the master's pages and the bubble
  { plate: 'fome', variant: 0 }, //        3 The Fog: the moor where the wheat rotted
  { plate: 'poco', variant: 0 }, //        4 The Well: the master's silver
  { plate: 'torre', variant: 0 }, //       5 A Escadaria
  { plate: 'torre', variant: 1 }, //       6 The Corridor of Seals
  { plate: 'belladona', variant: 0 }, //   7 The Antechamber: Belladonna and the dough
  { plate: 'duelo', variant: 0 }, //       8 O Duelo
  { plate: 'biblioteca', variant: 0 }, //  9 The Shelves
  { plate: 'biblioteca', variant: 1 }, // 10 O Scriptorium
  { plate: 'biblioteca', variant: 2 }, // 11 O Cofre
  { plate: 'biblioteca', variant: 3 }, // 12 The Green Lion
  { plate: 'observatorio', variant: 0 }, // 13 The Courtyard
  { plate: 'observatorio', variant: 1 }, // 14 The Hall of Clocks
  { plate: 'observatorio', variant: 2 }, // 15 The Gallery of Charts
  { plate: 'ciclo', variant: 0 }, //       16 The Dome: the Ouroboros
  { plate: 'jornada', variant: 0 }, //     17 The Road: the way back
  { plate: 'paes', variant: 0 }, //        18 The Bridge: the families waiting
  { plate: 'mosteiro', variant: 0 }, //    19 The Walls
  { plate: 'retorno', variant: 0 }, //     20 The Garden: the gate
];

/** The engraving of a stage (1 to 20). Outside the range (the Arena, the duel), the duel's. */
export function stagePlate(stage: number): StagePlate {
  return STAGE_PLATES[stage - 1] ?? { plate: 'duelo', variant: 0 };
}
