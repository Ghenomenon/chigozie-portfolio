// Keeps the page working with no signal. Pages and icons: try the network first, fall back to the saved copy.
// Sync calls are never cached.
const CACHE = 'goal-home-v2';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', '/assets/fonts/fraunces-wght.woff2', '/assets/fonts/bricolage-wght.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const isShellFont = SHELL.includes(url.pathname);
  if (e.request.method !== 'GET' || url.origin !== location.origin || (!url.pathname.startsWith('/goal/') && !isShellFont)) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || (isShellFont ? Response.error() : caches.match('index.html'))))
  );
});
