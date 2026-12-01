// Friar Anselmo's letter: appears before the first stage of a new match (DOM overlay).
import { byId, setShown } from './dom';
import { onAdvanceKey, setPortrait } from './dialogue';

// Returns a promise that resolves when the player closes the letter (button or Enter/Space).
// `portrait`: friar Anselmo's portrait (data URL), shown above the text.
export function showLetter(portrait?: string | null): Promise<void> {
  return new Promise(resolve => {
    const btn = byId('letter-btn');
    const close = (): void => {
      btn.removeEventListener('click', close);
      stopKeys();
      setShown('letter-overlay', false);
      resolve();
    };
    const stopKeys = onAdvanceKey(close);
    btn.addEventListener('click', close);
    setPortrait('letter-portrait', portrait);
    setShown('letter-overlay', true);
    btn.focus();
  });
}
