// =====================================================
// Service Worker - シンプルサッカード
// Functional Neuro Training
// =====================================================
const CACHE_NAME = 'simple-saccade-v1.0.2';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './FNT512.png',
  './FNT512-transparent.png'
];

// --------- INSTALL ---------
self.addEventListener('install', (event) => {
  console.log('[SW] install', CACHE_NAME);
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS).catch(err => {
        console.warn('[SW] cache addAll partial fail:', err);
      }))
      .then(() => self.skipWaiting())
  );
});

// --------- ACTIVATE ---------
self.addEventListener('activate', (event) => {
  console.log('[SW] activate', CACHE_NAME);
  event.waitUntil(
    caches.keys().then(names =>
      Promise.all(
        names.filter(n => n !== CACHE_NAME).map(n => {
          console.log('[SW] delete old cache:', n);
          return caches.delete(n);
        })
      )
    ).then(() => self.clients.claim())
  );
});

// --------- FETCH: Network-First with cache fallback ---------
// (iOS Safari の挙動を踏まえ Network First で常に新しい版を取りに行く)
self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  // Skip cross-origin (e.g. bodydiscovery.info link)
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(resp => {
        // Update cache with fresh response
        const copy = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(()=>{});
        return resp;
      })
      .catch(() =>
        caches.match(req).then(cached => cached || caches.match('./index.html'))
      )
  );
});

// --------- MESSAGE: allow page to trigger skipWaiting ---------
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
