// Potion Academy service worker: lets the game open offline after the first visit.
// - /assets/* (files with a hash in the name, they never change): cache first, otherwise the network (and store it).
// - the rest (the page, images, icons): network first (to get new versions) and, when offline, the cache.
// - the page sends the list of what it loaded ('warm') when the service worker takes control of it, so what was downloaded
//   before it existed also gets stored.
// To force everything to be cleared on every device, increase CACHE.
const CACHE = 'potion-academy-v1';
// ignoreVary: the server answers with `Vary: Origin`, and a module request (with Origin) would not match what was stored without it
const MATCH = { ignoreVary: true };

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('potion-academy-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const sameOrigin = url => new URL(url, self.location.href).origin === self.location.origin;

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !sameOrigin(req.url)) return;
  const url = new URL(req.url);
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req, MATCH).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, MATCH).then(hit => hit || caches.match(new URL('./', self.location.href).href, MATCH))),
  );
});

self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'warm' || !Array.isArray(event.data.urls)) return;
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      Promise.all(event.data.urls.filter(sameOrigin).map(u => cache.add(u).catch(() => {}))),
    ),
  );
});
