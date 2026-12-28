const CACHE_NAME = 'healthpulse-pwa-v5';
const CORE_ASSETS = [
  '/css/polish.css',
  '/css/auth.css',
  '/css/verify.css',
  '/js/auth.js',
  '/js/verify-ui.js',
  '/manifest.json',
  '/css/styles.css',
  '/css/v2.css',
  '/js/conditions.js',
  '/js/rules.js',
  '/js/reference-guides.js',
  '/js/charts.js',
  '/js/api.js',
  '/js/healthguide.js',
  '/js/report_parser.js',
  '/js/app.js',
  '/js/v2.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png'
];
const OPTIONAL_CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.2/dist/chart.umd.min.js'
];
const CACHEABLE_CDN_ORIGINS = new Set([
  'https://cdn.jsdelivr.net',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com'
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      // Best-effort cache of Chart.js CDN so offline Android charts still render
      await Promise.allSettled(
        OPTIONAL_CDN_ASSETS.map(async (assetUrl) => {
          const response = await fetch(assetUrl, { mode: 'cors' });
          if (response && response.ok) {
            await cache.put(assetUrl, response);
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('healthpulse-pwa-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Always hit network for API calls (offline fallback is handled by HealthAPI -> HealthRules)
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') return;
  // Same-origin static assets and whitelisted CDN libraries/fonts: cache-first + background refresh
  const publicAsset = url.origin === self.location.origin && (
    CORE_ASSETS.includes(url.pathname) || url.pathname.startsWith('/visualizations/')
  );
  if (publicAsset || CACHEABLE_CDN_ORIGINS.has(url.origin)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === 'opaque')) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});

