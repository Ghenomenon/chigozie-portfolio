// Cache the app shell. Always try the network first for the job list so the data is fresh.
const CACHE = 'sponsor-radar-v36';
const SHELL = ['./', 'index.html', 'styles.css', 'theme.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'fonts/hanken-grotesk-wght.woff2', 'cv.md', 'scripts/lib.mjs', 'scripts/apply-sheet.mjs', 'scripts/certificate.mjs', 'scripts/picks.mjs', 'scripts/visa.mjs', 'scripts/duties.mjs', '../jobs/elements.css', '../jobs/glass.css', '../jobs/wide.css', '../jobs/scripts/cv.mjs', '../jobs/scripts/ui.mjs', '../jobs/scripts/pay.mjs', '../jobs/scripts/map.mjs', '../jobs/scripts/geo.mjs', '../jobs/scripts/text.mjs', '../jobs/scripts/today.mjs', '../jobs/scripts/role.mjs', '../jobs/scripts/peek.mjs', '../jobs/scripts/progress.mjs', 'data/thresholds.json', 'data/visa-rules.json', 'data/places.json'];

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
