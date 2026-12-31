const CACHE_NAME = 'edupaje-v2.51.3';
const STATIC_ASSETS = [
  './',
  './index.html',
  './js/core.js',
  './js/storage.js',
  './js/gdrive.js',
  './js/curriculum-view.js',
  './js/schedule-view.js',
  './js/agenda-view.js',
  './js/groups-view.js',
  './js/grades-view.js',
  './js/student-profile.js',
  './js/seating-view.js',
  './js/init.js',
  './grade-engine.js',
  './grade-integrity.js',
  './backup-utils.js',
  './schedule-utils.js',
  './appointment-utils.js',
  './student-utils.js',
  './pending-task-utils.js',
  './curriculum-utils.js',
  './tailwind.css',
  './styles.css',
  './vendor/lucide-1.94.0.min.js',
  './vendor/jszip-3.10.1.min.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Solo se gestionan recursos propios. Google Identity Services y la API de Drive van directamente a la red.
  if (url.origin !== self.location.origin) return;

  const isNavigation = event.request.mode === 'navigate' || url.pathname.endsWith('index.html');

  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
