// Belladonna's short lines (pure text, testable). They appear as a caption over her,
// without pausing the game or blocking the player: they are a layer of character, not of rules.
export type BossLine = 'fire' | 'rain' | 'blink' | 'hurt' | 'furious' | 'defeat';

export const BOSS_LINES: Record<BossLine, readonly string[]> = {
  fire: ['Arde!', 'Queima, cachorro!'],
  rain: ['Chova, então!', 'Molhe-se!'],
  blink: ['Não me encontra.', 'Procura de novo.'],
  hurt: ['Ainda não!', 'Eu contei quem morreu.'],
  furious: ['Sabe quantos morreram?'],
  defeat: ['Quem alimenta a aldeia?'],
};

// Picks a line of the kind; `roll` in [0, 1) (default: random) makes the test deterministic.
export function pickBossLine(kind: BossLine, roll: number = Math.random()): string {
  const list = BOSS_LINES[kind];
  return list[Math.min(list.length - 1, Math.floor(roll * list.length))];
}
