// Chapters that already appear on the valley map but are still sealed (none today: the Library and the
// Observatory are already real chapters in chapters/): they have no stages, are not in
// STAGES or CHAPTER_LIST, and tapping them only shows the sealed notice. When one of them is created for
// real, turn it into a `ChapterSpec` in chapters/<name>.ts, add it to CHAPTER_LIST and remove it from here.
export interface UpcomingChapter {
  id: string;
  name: string;
  place: string; // place name (the map shows it in illegible script while sealed)
  icon: 'library' | 'observatory'; // icon drawn in MapScene
  hint: string; // what it is about
}

export const UPCOMING_CHAPTERS: readonly UpcomingChapter[] = []; // none at the moment: the Observatory joined the campaign

export const SEALED_MESSAGE = 'Selado. Este capítulo ainda não pode ser visitado.';

/** Sealed chapter: none of these can be opened for now. */
export function isUpcoming(id: string): boolean {
  return UPCOMING_CHAPTERS.some(c => c.id === id);
}
