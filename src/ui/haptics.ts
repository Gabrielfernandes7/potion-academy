// Short vibration on phones (only when the game is in touch mode): gives feedback on taking damage without relying on sound.
// Without support (desktop, iOS Safari) it does nothing.
export function buzz(ms = 40): void {
  try {
    if (document.body.classList.contains('touch-on')) navigator.vibrate?.(ms);
  } catch {
    // some browsers block vibration outside a gesture: that is fine
  }
}
