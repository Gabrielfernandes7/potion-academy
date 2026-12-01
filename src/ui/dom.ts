// DOM helpers. All the interface outside the canvas (HUD, overlays, menus) goes through here.

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento #${id} não encontrado no index.html`);
  return el as T;
}

export function setShown(id: string, shown: boolean): void {
  byId(id).classList.toggle('show', shown);
}

export function isShown(id: string): boolean {
  return byId(id).classList.contains('show');
}
