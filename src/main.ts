// Entry point: binds the DOM buttons to the game.
import './canvasGuard'; // first of all: without pixel reads, Phaser crashes on load (see canvasGuard.ts)
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles/main.css';
import { CANVAS } from './config';
import { audio } from './audio/AudioEngine';
import { SCENE_TRACKS } from './audio/tracks';
import { bootGame, retryGame, showMenu, startGame, textureDataUrl, showMap } from './game/launcher';
import { loadAudioPrefs, saveAudioPrefs } from './audio/prefs';
import { touch } from './input/touch';
import { byId } from './ui/dom';
import { bindMenuButtons, isMenuVisible } from './ui/menu';
import { closeMusicRoom, initMusicRoom, isMusicRoomOpen, openMusicRoom } from './ui/musicRoom';
import { bindHelp } from './ui/help';
import { bindSettings } from './ui/settings';
import { startGamepad } from './input/gamepad';
import { bindArena, isArenaOpen, openArena } from './ui/arena';
import { bindSaveTransfer } from './ui/saveTransfer';
import { registerServiceWorker } from './pwa';

function setupLayout(): void {
  const root = document.documentElement;
  root.style.setProperty('--canvas-w', String(CANVAS.width));
  root.style.setProperty('--canvas-h', String(CANVAS.height));
  // touch controls on touch screens (or with ?touch in the URL, to test on desktop)
  const forced = new URLSearchParams(location.search).has('touch');
  if (forced || window.matchMedia('(pointer: coarse)').matches) {
    document.body.classList.add('touch-on');
  }
  touch.bind(document);
}

// State of the player's audio choice (preferences), separate from what is playing right now.
const prefs = loadAudioPrefs();
audio.setMusicVolume(prefs.musicVolume);
audio.setSfxVolume(prefs.sfxVolume);

function setChip(id: string, label: string, on: boolean): void {
  const btn = byId(id);
  btn.textContent = `${label} ${on ? 'ON' : 'OFF'}`;
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-pressed', String(on));
}

function setMusicButton(on: boolean): void {
  setChip('music-btn', 'MÚSICA', on);
}

function setSfxButton(on: boolean): void {
  setChip('sfx-btn', 'EFEITOS', on);
}

// Turns music on or off. Turning it on outside a match only records the preference:
// the track starts when the match starts.
function applyMusicPref(on: boolean): void {
  prefs.music = on;
  saveAudioPrefs(prefs);
  audio.enabled = on;
  if (!on) audio.stop();
  else {
    audio.unlock();
    audio.playTrack(isMenuVisible() ? SCENE_TRACKS.menu : audio.trackId ?? SCENE_TRACKS.menu);
  }
  setMusicButton(on);
}

function applySfxPref(on: boolean): void {
  prefs.sfx = on;
  saveAudioPrefs(prefs);
  audio.sfx = on;
  setSfxButton(on);
}

// The first click on "JOGAR"/"COMEÇAR" unlocks audio (a browser requirement).
function play(): void {
  audio.unlock(); // the first click unlocks the browser's audio
  audio.sfx = prefs.sfx;
  audio.enabled = prefs.music; // music starts when the match begins (Main.init picks the track)
  setMusicButton(prefs.music);
  void startGame();
}

// Shows the name of the playing track next to the sound button.
function bindTrackName(): void {
  const label = byId('track-name');
  audio.onTrackChange = name => {
    label.textContent = name ?? '';
    label.classList.remove('fresh');
    if (name) {
      void label.offsetWidth; // restarts the entrance animation
      label.classList.add('fresh');
    }
  };
}

function bindButtons(): void {
  // the sound button always reflects whether music is actually playing
  // the button shows the player's preference, not the momentary state (music stops between stages)
  audio.onPlayingChange = () => setMusicButton(prefs.music);
  // any touch or key resumes audio if the browser suspended it
  const wake = (): void => {
    audio.unlock();
    // the menu has its own music: it starts on the first touch (the browser only allows sound after a gesture)
    if (isMenuVisible() && prefs.music && !audio.playing && !isMusicRoomOpen()) {
      audio.enabled = true;
      audio.playTrack(SCENE_TRACKS.menu);
    }
  };
  document.addEventListener('pointerdown', wake, { passive: true });
  document.addEventListener('keydown', wake);
  // iOS Safari only unlocks audio on 'touchend' and 'click' (a 'pointerdown' does not count as a gesture for sound)
  document.addEventListener('touchend', wake, { passive: true });
  document.addEventListener('click', wake, { passive: true });
  // coming back to the tab: the browser may have suspended audio while it was hidden
  document.addEventListener('visibilitychange', () => { if (!document.hidden) audio.resumeIfNeeded(); });

  // the alchemist's manuscript is a page of its own (manuscript.html), in the same mold as the story book
  const openManuscript = (): void => { location.assign('/manuscript.html'); };
  bindMenuButtons({ play, music: openMusicRoom, map: showMap, arena: openArena, manuscript: openManuscript });
  bindArena();
  bindSaveTransfer();
  byId('music-overlay').addEventListener('keydown', e => { if (e.key === 'Escape') closeMusicRoom(); });
  bindHelp();
  // top buttons do not keep focus: otherwise Space/Enter in the game would press them again
  document.addEventListener('click', e => {
    const chip = (e.target as HTMLElement).closest('.chip-btn');
    if (chip instanceof HTMLElement && chip.id !== 'help-btn') chip.blur();
  });
  byId('retry-btn').onclick = () => retryGame();
  byId('menu-btn').onclick = showMenu;
  byId('pause-menu-btn').onclick = showMenu;
  byId('resume-btn').onclick = () => touch.press('pause'); // consumed by the scene on the next frame

  bindSettings({
    musicVolume: () => prefs.musicVolume,
    sfxVolume: () => prefs.sfxVolume,
    setMusicVolume: v => { prefs.musicVolume = v; saveAudioPrefs(prefs); audio.setMusicVolume(v); },
    setSfxVolume: v => { prefs.sfxVolume = v; saveAudioPrefs(prefs); audio.setSfxVolume(v); },
  });
  startGamepad();
  byId('music-btn').onclick = () => applyMusicPref(!prefs.music);
  byId('sfx-btn').onclick = () => applySfxPref(!prefs.sfx);

  // Enter starts the game, but only while the menu is on screen (during a match, Enter is pause)
  window.addEventListener('keydown', e => {
    if (e.key === 'Enter' && isMenuVisible() && !isMusicRoomOpen() && !isArenaOpen()) {
      e.preventDefault();
      play();
    }
  });
}

setupLayout();
bindTrackName();
initMusicRoom({
  musicOn: () => prefs.music,
  unlock: () => audio.unlock(),
  maestroFrames: () => ['roo_maestro_0', 'roo_maestro_1'].map(k => textureDataUrl(k)).filter((u): u is string => !!u),
});
bindButtons();
setMusicButton(prefs.music);
setSfxButton(prefs.sfx);
audio.sfx = prefs.sfx;
audio.enabled = prefs.music;
bootGame();
registerServiceWorker();
