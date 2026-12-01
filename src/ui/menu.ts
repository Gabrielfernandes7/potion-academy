// Main menu in DOM (#menu), shown on top of the menu scene on the canvas.
import { byId, isShown, setShown } from './dom';
import { isArenaUnlocked } from '../game/arena';
import { isStageCompleted } from '../storage';

export function setMenuVisible(visible: boolean): void {
  setShown('menu', visible);
  // the Arena button only appears once the game is finished
  if (visible) byId('menu-arena').hidden = !isArenaUnlocked(isStageCompleted);
  document.body.classList.toggle('in-menu', visible);
}

export function isMenuVisible(): boolean {
  return isShown('menu');
}

export function bindMenuButtons(handlers: { play: () => void; music: () => void; map?: () => void; arena?: () => void; manuscript?: () => void }): void {
  byId('menu-play').onclick = handlers.play;
  byId('menu-music').onclick = handlers.music;
  if (handlers.manuscript) byId('menu-manuscript').onclick = handlers.manuscript;
  if (handlers.map) byId('menu-map').onclick = handlers.map;
  if (handlers.arena) byId('menu-arena').onclick = handlers.arena;
}
