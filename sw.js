const CACHE_VERSION = 'friendlyspaces-pwa-v31';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './styles/app.css',
  './scripts/app.js',
  './data/venues.json',
  './data/community-tips.json',
  './data/filters.json',
  './data/content.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/logo-friendly.png',
  './assets/FriendlySpaces_blue.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await cache.addAll(APP_SHELL);
      // Native builds provide this file; the hosted web app may not.
      await cache.add('./scripts/map-config.js').catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => (key === CACHE_VERSION ? null : caches.delete(key))))
    )
  );
  self.clients.claim();
});

function networkFirst(request) {
  return fetch(request)
    .then((response) => {
      const copy = response.clone();
      caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
      return response;
    })
    .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')));
}

function cacheFirst(request) {
  return caches.match(request).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
      return response;
    });
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.includes('/assets/') || url.pathname.includes('/icons/')) {
      event.respondWith(cacheFirst(request));
      return;
    }
  }

  if (url.hostname.includes('unpkg.com') || url.hostname.includes('tile.openstreetmap.org')) {
    event.respondWith(cacheFirst(request));
    return;
  }
});
