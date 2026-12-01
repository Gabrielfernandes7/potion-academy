// Story book (history.html): table of contents navigation and the switch for the game notes.
// The text lives in the HTML; only behavior is here. Script source: docs/12-historia.md.
import '../canvasGuard'; // first of all: without pixel reads, Phaser crashes on load (see canvasGuard.ts)
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '../styles/history.css';

const NOTES_KEY = 'history_notes';

function readPref(): boolean {
  try { return localStorage.getItem(NOTES_KEY) !== 'off'; } catch { return true; }
}

function writePref(on: boolean): void {
  try { localStorage.setItem(NOTES_KEY, on ? 'on' : 'off'); } catch { /* no storage: applies only to this visit */ }
}

// "Para o jogo" notes on or off (the reader who only wants the story turns them off).
const toggle = document.getElementById('notes-toggle') as HTMLInputElement | null;
const applyNotes = (on: boolean): void => { document.body.classList.toggle('no-notes', !on); };
if (toggle) {
  toggle.checked = readPref();
  applyNotes(toggle.checked);
  toggle.addEventListener('change', () => { applyNotes(toggle.checked); writePref(toggle.checked); });
}

// The visible chapter lights up the table of contents item.
const links = new Map<string, HTMLAnchorElement>();
document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]').forEach(a => links.set(a.hash.slice(1), a));

const chapters = document.querySelectorAll<HTMLElement>('.chapter');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach(a => a.removeAttribute('aria-current'));
      links.get(e.target.id)?.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-20% 0px -70% 0px' });
  chapters.forEach(c => io.observe(c));
}

// Roo's birth scene: the game (Phaser) only loads when the reader presses the button.
const playBtn = document.getElementById('birth-play') as HTMLButtonElement | null;
const birthCanvas = document.getElementById('birth-canvas') as HTMLCanvasElement | null;
const birthCaption = document.getElementById('birth-caption');
if (playBtn && birthCanvas && birthCaption) {
  playBtn.addEventListener('click', async () => {
    playBtn.disabled = true;
    playBtn.textContent = 'Carregando...';
    try {
      const { playBirthScene } = await import('./birthScene');
      birthCanvas.hidden = false;
      playBtn.textContent = 'Tocando...';
      await playBirthScene(birthCanvas, birthCaption);
      playBtn.textContent = 'Ver de novo';
    } catch {
      birthCaption.textContent = 'Não foi possível carregar a cena.';
      playBtn.textContent = 'Tentar de novo';
    }
    playBtn.disabled = false;
  });
}
