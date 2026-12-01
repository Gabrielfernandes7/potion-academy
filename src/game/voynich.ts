// Voynich Manuscript-style decoration (pure, testable): codex sections, folio numbering and
// words in "Voynichese". The Voynich (Beinecke MS 408) is a vellum codex from the early 15th century,
// written in a language nobody has deciphered, with sections of plants (herbal), circular diagrams of
// stars (astronomical/astrological), baths with tubes (balneological), pharmacy jars with herbs
// (pharmaceutical) and short paragraphs marked with stars (recipes). Here we use it only as an aesthetic:
// the words are rolled with the EVA alphabet and say nothing.
import { mulberry32 } from '../audio/tracks';

export type SectionId = 'herbaria' | 'astronomica' | 'balneologica' | 'farmaceutica' | 'receitas';

export interface Section { name: string; note: string }

export const SECTIONS: Record<SectionId, Section> = {
  herbaria: { name: 'Seção herbária', note: 'plantas e raízes' },
  astronomica: { name: 'Seção astronômica', note: 'astros e círculos' },
  balneologica: { name: 'Seção balneológica', note: 'banhos e tubos' },
  farmaceutica: { name: 'Seção farmacêutica', note: 'vidros e ervas' },
  receitas: { name: 'Seção das receitas', note: 'parágrafos de estrelas' },
};

/** Folio: two sides per leaf, "r" (recto) and "v" (verso). Index 0 = f. 1r, 1 = f. 1v, 2 = f. 2r... */
export function folioLabel(index: number): string {
  const i = Math.max(0, Math.floor(index));
  return `f. ${Math.floor(i / 2) + 1}${i % 2 === 0 ? 'r' : 'v'}`;
}

// Very frequent words in the real manuscript, in EVA transcription.
export const EVA_COMMON: readonly string[] = ['daiin', 'ol', 'chedy', 'qokeedy', 'qokaiin', 'shedy', 'aiin', 'okeey', 'qokain'];

// Letters the EVA transcription uses; the generator never leaves them.
export const EVA_LETTERS = 'acdefhiklmnopqrsty';

const PRE = ['qo', 'ch', 'sh', 'd', 's', 'o', 'k', 't', 'y', ''];
const MID = ['k', 't', 'ke', 'te', 'ch', 'she', 'l', 'd', ''];
const VOW = ['ai', 'ee', 'e', 'o', 'a', 'ei'];
const END = ['iin', 'in', 'dy', 'y', 'l', 'r', 'm', 'n', 'ol', 'ar'];

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const pick = <T,>(list: readonly T[], r: () => number): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))];

/** `count` words in Voynichese, always the same for the same seed (the page does not change on every visit). */
export function voynichWords(seed: string, count: number): string[] {
  const r = mulberry32(seedOf(seed));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(r() < 0.35 ? pick(EVA_COMMON, r) : pick(PRE, r) + pick(MID, r) + pick(VOW, r) + pick(END, r));
  }
  return out;
}

/** Lines of Voynichese text (each line, `perLine` words). */
export function voynichLines(seed: string, lines: number, perLine: number): string[] {
  const words = voynichWords(seed, lines * perLine);
  return Array.from({ length: lines }, (_, i) => words.slice(i * perLine, (i + 1) * perLine).join(' '));
}
