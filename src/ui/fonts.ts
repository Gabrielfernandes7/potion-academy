// The canvas only draws text with the right font if it is already loaded.
// Waits for the fonts (with a time limit) before creating the game.
const FONTS = ['700 20px Cinzel', '700 14px Nunito'];

export async function ensureFonts(timeoutMs = 1500): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const load = Promise.all(FONTS.map(f => document.fonts.load(f))).then(() => undefined, () => undefined);
  const timeout = new Promise<void>(resolve => setTimeout(resolve, timeoutMs));
  await Promise.race([load, timeout]);
}
