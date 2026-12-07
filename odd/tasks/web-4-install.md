# Web stage 4 — deploy to GitHub Pages and install on iPhone

Web line stage 4 (see `AGENTS.md` §8): publish the PWA on GitHub Pages under
`/goat/` and make it installable from Safari on the iPhone. First task
dispatched from Gentle Shell: the coordinator wrote this file; the `opencode`
terminal agent implements it in `/home/samrdx/Proyectos/goat-opencode` on
branch `web/4-install`.

## Specs

- S1 — Goal, from `AGENTS.md` §8 (verbatim): "El objetivo no es publicar en
  tiendas: es usar la app en el gimnasio desde el iPhone, **sin red y sin
  cuentas de desarrollador**. La PWA instalada en la pantalla de inicio es el
  único camino que cumple las tres condiciones." Stage row (verbatim):
  "| 4 | Instalación en iPhone (manifest + iconos) | pendiente |".
- S2 — Subpath-safe build. `npm run build:web` produces a `dist/` that works
  when served at `https://samrdx.github.io/goat/` (repo `samrdx/goat` is
  public). Every URL the app loads (HTML, JS chunks, assets, exercise photos,
  wa-sqlite wasm and worker, `sw.js`) resolves under `/goat/`. The work already
  started is the starting point, uncommitted in this worktree:
  `scripts/make-dist-subpath-safe.mjs` (rewrites `src="/`, `href="/`,
  `source="/` to `./` in `dist/index.html` only), the `build:web` line in
  `package.json`, `public/index.html`, `public/sw.js`. Known gap: JS chunks and
  asset URLs may still be domain-absolute; Expo's `experiments.baseUrl` is an
  alternative (supported by the installed CLI). Choose one and prove it.
  The dev server at the root (`npx expo start --web`) keeps working. A deep
  link or reload on any route (`/goat/history`, `/goat/workout/<id>`) opens
  the app, never the host's 404 page.
- S3 — Installable on iPhone. A web app manifest (name `Goat`, `display:
  standalone`, `start_url` and `scope` relative to the subpath, background and
  theme `#0A0B0D`, icons 192 and 512, plus a maskable one), a 180×180
  `apple-touch-icon`, and in `public/index.html`: `apple-mobile-web-app-capable`,
  `apple-mobile-web-app-title`, `apple-mobile-web-app-status-bar-style`,
  `theme-color`, and `viewport-fit=cover` in the viewport. Icons are rendered
  from `design/brand/logo-mark.svg` or `assets/images/icon.png` (1024×1024),
  never drawn by hand, and committed under `public/`.
- S4 — Deploy. A GitHub Actions workflow publishes `dist/` to Pages on every
  push to `main` (build with `npm ci && npm run build:web`, deploy with the
  official Pages actions). Turning Pages on in the repo settings (Source:
  GitHub Actions) is a human step; the task stops and asks for it.
- S5 — Offline still works under the subpath: after one online load, the
  installed app opens and records a set with the network off, and the data
  persists in OPFS across reloads.
- S6 — Nothing regresses: `npm run verify` stays green and the test count
  does not go below the baseline in `AGENTS.md` §6 (48 suites / 354 tests).
  New script logic is a pure function with Jest tests in the same commit.
  Docs follow the behavior: a short "Instalar en el iPhone" section (Safari →
  Compartir → Agregar a pantalla de inicio) and the Pages URL in `docs/`. The
  coordinator updates `AGENTS.md` §8 and `odd/STATUS.md` when it closes the
  task.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S2, S6 | OC (terminal `opencode`, `goat-opencode`) | Finish the subpath-safe build from the uncommitted work; extract the rewrite into a tested pure function; prove it by serving `dist/` under a `/goat/` prefix locally with zero 404s in the network log | 864e375 |
| T2 | S3, S6 | OC | Manifest, rendered icons, iOS meta tags; check in the local `/goat/` build that the manifest and icons load | d892601 |
| T3 | S4 | OC (Risk: item 5, own commit) | Pages workflow under `.github/workflows/`; stop and ask the human to enable Pages | 2ad2beb |
| T4 | S5, S6 | OC + human | Local offline check under `/goat/`; docs and STATUS; the human installs it on the iPhone and confirms | 13eaa73, 8c06877 (S5 verificado localmente con la red apagada; falta que el humano instale y confirme en el iPhone) |
| T5 | S2, S5, S6 | OC | Fixes from the review and the verifier (L4): `dist/404.html` as a byte-for-byte copy of `index.html` produced by `build:web` and asserted by `check-dist-subpath.mjs`; `sw.js` caches a navigation only when `response.ok` and otherwise serves the precached shell; run the subpath guard after `apply-sw-manifest.mjs` so `BUILD_FILES` is checked; tests for the pure helper and for the CLI failure paths (empty `GOAT_BASE_URL`, missing `dist/`); fix the Chrome-on-iOS note in `docs/web-pwa.md` | a0f7259 |
| T6 | S4 | OC (Risk: item 5, own commit) | Workflow hardening: `pages: write` and `id-token: write` only on the `deploy` job (build keeps `contents: read`); `cancel-in-progress: false` | bcab68c |

Rules for the agent: read `AGENTS.md` and this file up to `## Log` before
starting; stay inside the `opencode` edit surface of `AGENTS.md` §2 (it
includes `public/**`, `.github/workflows/**`, `docs/**` and the Commit column
of this file); one Conventional Commit per task in English, with its tests; push only `web/4-install`; never open or merge a PR without explicit
human approval (then use `goat-pr`). Report which `S#` each commit covers and
fill the Commit column.

## Log

- L1 — 2026-12-07, user (verbatim): "actualiza agents ya que usaremos
  difinitivamente gentle-shell y arma el task para opencode para enviar un
  agente a trabajar y podamos lograr nuestra primera orquestacion desde
  gentle-shell". Earlier in the same session the user chose "Deploy a GitHub
  Pages + instalar en iPhone" as the next step.
- L2 — 2026-12-07, coordinator: the uncommitted Pages work moved from
  `goat-agy` (on the merged `feat/session-names`) to this worktree on
  `web/4-install`, branched from `origin/main` at `613ce62`. The repo is
  public, so Pages has no plan cost. No `.github/` directory exists yet (the
  E2E workflow was removed in `e8f2d60`).
- L3 — 2026-12-07, coordinator: `npm run verify` on clean `main` (`613ce62`)
  gave 48 suites / 354 tests with 1 failure, `__tests__/ui/app-alert.test.tsx`
  "requires explicit confirmation on a destructive dialog", by the 5 s Jest
  timeout under load (the file alone passes 4/4 in 0.6 s, twice). It is a
  pre-existing flake in `agy`'s surface, not caused by this task; rerun the
  file alone before blaming a change.
- L4 — 2026-12-07, coordinator: after T4 (`d4b02f8`), `npm run verify` gave
  49 suites / 376 tests with only the L3 flake failing, and
  `GOAT_BASE_URL=/goat npm run build:web` exited 0 (18 files under `/goat/`,
  164 precached). Native review `review-8d0943ff3e6742e2` (lenses risk and
  reliability) approved with advisory findings R1-001 (workflow-level
  permissions), R3-pages-cancel (`cancel-in-progress: true`),
  R3-pages-deeplink-404 (no `404.html`; `sw.js` stores non-ok navigations as
  `index.html`), R3-precache-unproven (guard runs before
  `apply-sw-manifest.mjs`), R3-cli-untested. The independent verifier served
  `dist/` under `/goat/`: every asset and all 164 precache entries returned
  200, but `/goat/workout/1` and `/goat/history` returned 404, so S2 fails on
  deep links; S3 and S6 pass; S4 passes with the same permission and
  cancel notes; S5 logic passes, the real offline run stays for the human.
  S2 was corrected: there is no `npm run web` script, the dev command is
  `npx expo start --web`. T5 and T6 open for these fixes.
- L5 — 2026-12-07, coordinator: after T5 (`a0f7259`) and T6 (`bcab68c`),
  `npm run verify` passed 51 suites / 382 tests with no failure, and
  `npm run build:web` exited 0 with `dist/404.html` byte-identical to
  `dist/index.html` and every build URL under `/goat/`. Native review
  `review-fd5aef3e3224ca98` approved; one advisory finding,
  R3-sw-nocache-unproven: no test covers the non-ok navigation when the shell
  is in no cache (it returns the failing response), nor the opaque-redirect
  case. Left as follow-up. Open: push, enabling Pages, the iPhone check (S5).
