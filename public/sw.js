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
 * Two classes of files:
 * - Essentials (shell, JS chunks, CSS, fonts, wasm, manifest, icons):
 *   precached at install. If any of them fails, install fails and the browser
 *   retries on a later load, so a build that cannot start offline never
 *   activates.
 * - Exercise photos: filled in the background after activation and on every
 *   later worker start, with retries and backoff. They never block install,
 *   and their cache survives deploys because photo URLs carry a content hash.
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
const PHOTO_CACHE = 'goat-photos';
const SHELL_CACHE = `${SHELL_CACHE_PREFIX}${BUILD_ID}`;
const RUNTIME_CACHE = `${RUNTIME_CACHE_PREFIX}${BUILD_ID}`;
// Replaced by scripts/apply-sw-manifest.mjs inside dist/ after the export.
const BUILD_FILES = /* @goat-build-files */ [];

const PHOTO_PREFIX = 'assets/assets/exercises/';
const PHOTO_ATTEMPTS = 3;
const PHOTO_BACKOFF_MS = [1000, 3000];
// The app asks free-exercise-db for a photo when react-native-web cannot
// resolve the bundled asset (`Image.resolveAssetSource` is missing there).
// The bundled copy is the same picture, so the worker maps the remote request
// to it instead of leaving the photo online-only.
const REMOTE_PHOTO_HOST = 'raw.githubusercontent.com';
const REMOTE_PHOTO_PATH = /^\/yuhonas\/free-exercise-db\/main\/exercises\/([^/]+)\/(\d)\.jpg$/;
const BUNDLED_PHOTO_PATH = /^assets\/assets\/exercises\/([^/]+)\/(\d)\.[^/]+\.jpg$/;

function isPhoto(path) {
  return path.startsWith(PHOTO_PREFIX);
}

const ESSENTIAL_FILES = [
  ...new Set(['index.html', ...BUILD_FILES.filter((file) => !isPhoto(file))]),
];
const PHOTO_FILES = BUILD_FILES.filter(isPhoto);

const BUNDLED_PHOTOS = new Map();
for (const path of PHOTO_FILES) {
  const match = path.match(BUNDLED_PHOTO_PATH);
  if (match) {
    BUNDLED_PHOTOS.set(`${match[1]}/${match[2]}`, path);
  }
}

function absoluteUrl(path) {
  return new URL(path, self.location.href).href;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function precacheEssentials() {
  const cache = await caches.open(SHELL_CACHE);
  const failures = [];
  // Individual adds, not addAll: every failure is collected, then the whole
  // install is rejected if any essential is missing.
  // Relative to this worker's own location, so the same build works at the
  // domain root and under a hosting subpath (e.g. /goat/ on GitHub Pages).
  await Promise.all(
    ESSENTIAL_FILES.map(async (path) => {
      try {
        await cache.add(new Request(path, { cache: 'reload' }));
      } catch (error) {
        failures.push(path);
        console.warn(`[goat-sw] essential precache miss ${path}:`, error);
      }
    }),
  );
  if (failures.length > 0) {
    throw new Error(
      `[goat-sw] ${failures.length} essential file(s) failed to precache: ${failures.join(', ')}`,
    );
  }
}

async function essentialCacheComplete() {
  const cache = await caches.open(SHELL_CACHE);
  const cached = new Set((await cache.keys()).map((request) => request.url));
  return ESSENTIAL_FILES.every((path) => cached.has(absoluteUrl(path)));
}

async function activateBuild() {
  // Never delete a previous build's caches until this build can start offline:
  // a deploy on bad signal must not leave the app with less than it had.
  if (await essentialCacheComplete()) {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(
          (key) =>
            (key.startsWith(SHELL_CACHE_PREFIX) || key.startsWith(RUNTIME_CACHE_PREFIX)) &&
            key !== SHELL_CACHE &&
            key !== RUNTIME_CACHE,
        )
        .map((key) => caches.delete(key)),
    );
  }
  await self.clients.claim();
}

async function fetchPhoto(cache, path) {
  for (let attempt = 0; attempt < PHOTO_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(new Request(path, { cache: 'reload' }));
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      await cache.put(new Request(path), response);
      return;
    } catch (error) {
      if (attempt === PHOTO_ATTEMPTS - 1) {
        console.warn(`[goat-sw] photo miss ${path}:`, error);
        return;
      }
      await delay(PHOTO_BACKOFF_MS[attempt]);
    }
  }
}

async function prunePhotoCache(cache) {
  const wanted = new Set(PHOTO_FILES.map(absoluteUrl));
  const keys = await cache.keys();
  const current = new Set(keys.map((request) => request.url));
  // Old photos are removed only once the current list is complete.
  if (![...wanted].every((url) => current.has(url))) {
    return;
  }
  await Promise.all(
    keys.filter((request) => !wanted.has(request.url)).map((request) => cache.delete(request)),
  );
}

async function fillPhotoCache() {
  if (PHOTO_FILES.length === 0) {
    return;
  }
  const cache = await caches.open(PHOTO_CACHE);
  await Promise.all(
    PHOTO_FILES.map(async (path) => {
      if (await cache.match(new Request(path), { ignoreSearch: true })) {
        return;
      }
      await fetchPhoto(cache, path);
    }),
  );
  await prunePhotoCache(cache);
}

let photoFill;
// One fill per worker start: every app open retries the photos still missing.
function fillPhotosOnce() {
  if (!photoFill) {
    photoFill = fillPhotoCache().catch((error) => console.warn('[goat-sw] photo fill:', error));
  }
  return photoFill;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheEssentials().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activateBuild());
  event.waitUntil(fillPhotosOnce());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }
  const url = new URL(request.url);
  if (url.hostname === REMOTE_PHOTO_HOST) {
    const remote = url.pathname.match(REMOTE_PHOTO_PATH);
    const bundled = remote ? BUNDLED_PHOTOS.get(`${remote[1]}/${remote[2]}`) : undefined;
    if (bundled) {
      event.respondWith(
        (async () => {
          const cached = await caches.match(new Request(bundled), { ignoreSearch: true });
          if (cached) {
            return cached;
          }
          const response = await fetch(new Request(bundled));
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(PHOTO_CACHE).then((cache) => cache.put(new Request(bundled), copy)),
            );
          }
          return response;
        })().catch(() => Response.error()),
      );
    }
    return;
  }
  if (url.origin !== self.location.origin) {
    return;
  }

  event.waitUntil(fillPhotosOnce());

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
          event.waitUntil(
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(new Request('index.html'), copy)),
          );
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
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
        .catch(() => Response.error());
    }),
  );
});
