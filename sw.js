/* Bloom offline cache: the app opens without a connection; sync catches up when it is back. */
const CACHE = 'bloom-1.16.0';
const FILES = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'js/books2.js',
  'js/cats.js',
  'js/charts.js',
  'js/clock.js',
  'js/config.js',
  'js/core.js',
  'js/delight.js',
  'js/extras.js',
  'js/flora.js',
  'js/forest.js',
  'js/gcal.js',
  'js/gsync.js',
  'js/main.js',
  'js/more.js',
  'js/nook.js',
  'js/pages.js',
  'js/sample.js',
  'js/scene.js',
  'js/sky.js',
  'js/spotify.js',
  'js/sync.js',
  'js/terrain.js',
  'js/today.js',
  'js/valley.js',
  'js/viz.js',
  'js/weather.js',
  'js/welcome2.js',
  'fonts/DMSans.woff2',
  'fonts/Fraunces.woff2',
  'fonts/InstrumentSerif.woff2',
  'fonts/Inter.woff2',
  'fonts/Lora.woff2',
  'fonts/Nunito.woff2',
  'fonts/Outfit.woff2',
  'fonts/PlayfairDisplay.woff2',
  'fonts/PlusJakartaSans.woff2'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // cloud, weather, books: always live
  // app files: use the network when it answers, the cache when offline
  e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => r.redirected ? fetch(e.request) : r).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
