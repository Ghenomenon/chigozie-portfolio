// Cache the app shell. Always try the network first for the job list so the data is fresh.
const CACHE = 'job-radar-v34';
const SHELL = ['./', 'index.html', 'styles.css', 'elements.css', 'glass.css', 'wide.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'fonts/hanken-grotesk-wght.woff2', 'cv.md', 'scripts/cv.mjs', 'scripts/geo.mjs', 'scripts/ui.mjs', 'scripts/pay.mjs', 'scripts/map.mjs', 'scripts/progress.mjs', 'scripts/text.mjs', 'scripts/today.mjs', 'scripts/peek.mjs', 'scripts/lights.mjs', 'scripts/role.mjs', 'scripts/repeats.mjs', '../sponsor-radar/scripts/visa.mjs', '../sponsor-radar/scripts/duties.mjs', 'data/places.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/.netlify/')) return; // advert reader: never cache
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req))
  );
});
