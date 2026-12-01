// Registers the service worker (public/sw.js) only in production: in development it would get in the way of Vite reloading.
// To turn it off on a device: open the game with `?nosw` (and clear the site data).

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  if (new URLSearchParams(location.search).has('nosw')) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then(reg => {
        // what was downloaded before the service worker existed also goes into the cache (to open offline)
        const urls = performance.getEntriesByType('resource').map(e => e.name).concat(location.href);
        reg.active?.postMessage({ type: 'warm', urls });
      })
      .catch(() => { /* without a service worker the game works the same, it just does not open offline */ });
  });
}
