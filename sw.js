// Service worker : l'application s'ouvre même sans réseau (chantier, cave, parking…).
// Photos : cache d'abord (elles ne changent pas). Le reste : réseau d'abord, cache en secours,
// pour que les mises à jour du site arrivent tout de suite.

const VERSION = 'epo-v15';
const SHELL = [
  './',
  'index.html',
  'configurateur.html',
  'manifest.webmanifest',
  'assets/css/app.css',
  'assets/css/configurateur.css',
  'assets/js/app.js',
  'assets/js/dom.js',
  'assets/js/options.js',
  'assets/js/styles.js',
  'assets/icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(request.destination === 'image' ? cacheFirst(request) : networkFirst(request));
});
