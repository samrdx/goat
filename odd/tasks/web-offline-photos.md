# Web — exercise photos must work offline after a bad-signal first load

The installed PWA lost exercise photos on an iPhone at the gym with very bad
signal. Owner: `opencode` (terminal in `goat-opencode`, branch
`web/offline-photos`, from `main` `dc96572`). Written by the coordinator on
2026-12-09.

## Specs

- S1 — User report (verbatim): "en las imagenes no todas se cargaron al tener
  tan mala señal en el gimnasio y agregar un nuevo ejercicio estos no podia
  ver las imagenes, lo cual no ocurria con la primera cargada ya cuando se iba
  el internet me quedaba sin visualizar las imagenes."
- S2 — Root causes found in `public/sw.js` (see L2), to be fixed:
  1. install: every `cache.add` swallows its own failure and install always
     calls `skipWaiting`, so a partial precache activates and is never
     repaired until the next deploy;
  2. activate deletes the previous build's caches without checking that the
     new ones are complete;
  3. runtime `cache.put` for assets runs outside `event.waitUntil`, so iOS can
     kill the worker before the write lands;
  4. not verified: whether the URL the app requests for a photo equals the
     cached key (the deployed cache keys have no query string; the requested
     URL in Safari was not observed).
- S3 — Two classes of files. Essentials (`index.html`, JS chunks, CSS, fonts,
  wasm, manifest, icons, `404.html`) are precached at install; if any
  essential fails, install fails and the browser retries on a later load (it
  never activates a build that cannot start offline). Photos
  (`assets/assets/exercises/**`) do not block install: after activation the
  worker downloads every missing photo in the background, retrying each failed
  file with backoff, and every later worker start (app open) checks for
  missing photos and fetches them again until all are cached. A photo cache
  that survives deploys is allowed because photo URLs carry a content hash;
  entries not in the current build list are removed only after the current
  list is complete.
- S4 — Activation never deletes a previous cache until the new essential
  cache is complete, so a deploy on bad signal never leaves the app with less
  than it had.
- S5 — Every runtime `cache.put` is awaited inside `event.waitUntil`. A
  cache-first asset miss that fails offline returns a failed response without
  throwing inside the worker.
- S6 — Prove S2.4 in a real browser: serve `dist/` under `/goat/`, open the
  exercise picker in Chromium (Playwright, as in earlier web checks) and
  compare every photo URL the page requests with the cache keys. If any
  differ (query string, path form), normalize them so offline matches hit,
  with a test.
- S7 — Tests first (`__tests__/scripts/service-worker.test.ts` and a new test
  for `scripts/apply-sw-manifest.mjs` if its output changes), each written RED
  before the fix: a failing photo fetch at install still activates with
  essentials and a later retry caches the photo; a failing essential rejects
  install; activate keeps the old cache while the new essential cache is
  incomplete; the background fill skips photos already cached; cache-first
  serves a cached photo offline; the runtime `put` runs under `waitUntil`.
  `npm run verify` green at or above 51 suites / 384 tests; `npm run
  build:web` still passes its subpath check.
- S8 — Human check after deploy, written in `docs/web-pwa.md`: open the
  installed app online once and leave it in the foreground for about a
  minute, switch to airplane mode, open "Agregar ejercicio": every catalog
  thumbnail shows.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S2.4, S6 | OC (terminal `opencode`, `goat-opencode`) | Observe the real photo request URLs against the cache keys; normalize only if they differ | `cf90619` |
| T2 | S2, S3, S4, S5, S7 | OC | Essentials vs photos precache, background fill with retries, safe activate, `waitUntil` on puts; tests first | `bb92e8b` |
| T3 | S8 | OC + human | Docs for the airplane-mode check; the human runs it on the iPhone after deploy | `9903572` |

Out of scope (separate follow-up for `agy`): a placeholder when a photo fails
to load and a visible "fotos sin conexión: N de 118" status.

Rules: read `AGENTS.md` and this file up to `## Log`; one Conventional Commit
per task in English with its tests; fill the Commit column; do not push or
open a PR; report which `S#` each commit covers and the RED you observed.

## Log

- L1 — 2026-12-09, user report: see S1.
- L2 — 2026-12-09, coordinator: the deployed site (desktop, good network)
  holds `goat-shell-6a69f6712346` with 164 entries, 141 of them images, keys
  without query strings, so a complete precache works. An explorer read
  `public/sw.js`: per-file `.catch` + unconditional `skipWaiting` in install,
  `activate` deleting other `goat-shell-*`/`goat-runtime-*` caches without a
  completeness check, and `cache.put` outside `waitUntil` in the cache-first
  path. Photos render through react-native-web `Image` (CSS background via
  `ImageLoader`), so the worker does intercept them. The Gentle Shell browser
  (WebKitGTK) shows "Error de base" for this app, so the picker could not be
  opened there; use Chromium.
