/*
 * Goat web shell service worker.
 *
 * Hand-written on purpose (no workbox dependency): the app is a local-first
 * SPA, so serving offline means precaching the app shell and keeping every
 * same-origin build asset it ever loaded.
 *
 * Strategies:
 * - Navigations: network first, cached shell on failure. Users online get the
 *   fresh build; in airplane mode the last shell keeps working.
 * - Everything else (hashed JS bundles, fonts, bundled exercise photos):
 *   cache first. Hashed filenames make stale entries harmless, and a new
 *   build simply adds new entries on first use.
 */
const SHELL_CACHE = 'goat-shell-v1';
const RUNTIME_CACHE = 'goat-runtime-v1';
const SHELL_ASSETS = ['/', '/index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Remote fallbacks (e.g. free-exercise-db) stay online-only.
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() =>
          caches
            .match('/index.html', { cacheName: SHELL_CACHE })
            .then((cached) => cached ?? caches.match('/index.html')),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
