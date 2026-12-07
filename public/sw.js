/*
 * Goat web shell service worker.
 *
 * Hand-written on purpose (no workbox dependency): the app is a local-first
 * SPA, so serving offline means precaching the whole build, not just the
 * shell. `npm run build:web` runs the export and then rewrites this file
 * inside dist/ with the full build file list (BUILD_FILES) and a content
 * build id (BUILD_ID). Until then this source version precaches the shell
 * only, which is a degraded-but-working state.
 *
 * Strategies:
 * - Navigations: network first, cached shell on failure. Users online get
 *   the fresh build; in airplane mode the precached shell keeps working.
 * - Everything else (hashed JS chunks, fonts, exercise photos, wasm):
 *   cache first. Hashed filenames make stale entries harmless, and a new
 *   build carries a new cache name so a deploy replaces the previous one.
 * - Remote fallbacks (e.g. free-exercise-db) stay online-only.
 */
const BUILD_ID = '@goat-build-id@';
const SHELL_CACHE_PREFIX = 'goat-shell-';
const RUNTIME_CACHE_PREFIX = 'goat-runtime-';
const SHELL_CACHE = `${SHELL_CACHE_PREFIX}${BUILD_ID}`;
const RUNTIME_CACHE = `${RUNTIME_CACHE_PREFIX}${BUILD_ID}`;
// Replaced by scripts/apply-sw-manifest.mjs inside dist/ after the export.
const BUILD_FILES = /* @goat-build-files */ [];

async function precacheBuild() {
  const cache = await caches.open(SHELL_CACHE);
  // Individual puts, not addAll: one missing file must not abort the rest.
  // Relative to this worker's own location, so the same build works at the
  // domain root and under a hosting subpath (e.g. /goat/ on GitHub Pages).
  const urls = ['index.html', ...BUILD_FILES];
  await Promise.all(
    urls.map((path) =>
      cache.add(new Request(path, { cache: 'reload' })).catch((error) => {
        console.warn(`[goat-sw] precache miss ${path}:`, error);
      }),
    ),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheBuild().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key.startsWith(SHELL_CACHE_PREFIX) || key.startsWith(RUNTIME_CACHE_PREFIX)) &&
                key !== SHELL_CACHE &&
                key !== RUNTIME_CACHE,
            )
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
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (!response.ok) {
            // A navigation redirect comes back opaque (status 0): the browser
            // follows it only if the worker returns it, so never swap it for
            // the shell and never cache it.
            if (response.type === 'opaqueredirect' || response.status === 0) {
              return response;
            }
            // A 404 page, a captive portal or a half-deployed build must never
            // replace the shell: keep the good copy and serve it instead.
            const cached =
              (await caches.match(new Request('index.html'), { cacheName: SHELL_CACHE })) ??
              (await caches.match(new Request('index.html')));
            return cached ?? response;
          }
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(new Request('index.html'), copy));
          return response;
        })
        .catch(() =>
          caches
            .match(new Request('index.html'), { cacheName: SHELL_CACHE })
            .then((cached) => cached ?? caches.match(new Request('index.html'))),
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
