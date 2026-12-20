const CACHE = 'rifai-shell-v5';
const SHELL = ['./', './index.html', './manifest-v3.webmanifest',
  './icon-192.png?v=3', './icon-512.png?v=3', './icon-maskable-512.png?v=3'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // pages and the manifest always try the network first, so a new icon shows up
  const fresh = event.request.mode === 'navigate' ||
    url.pathname.endsWith('.webmanifest') || url.pathname.endsWith('.html');
  if (fresh) {
    event.respondWith(
      fetch(event.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(event.request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((hit) => hit || fetch(event.request).catch(() => caches.match('./index.html')))
  );
});
