# Session names + history actions + P2 + web robustness

Feature batch requested 2026-11-29: name and rename workouts, give Historial
real actions, add the P2 backlog items, and make JSON export/import work in
the browser.

## Specs

- S1 — Name sessions. The user, verbatim: "pense en poder ponerle nombre o
  renombrar lo que son las rutinas que aparecen en la vista 'hoy' asi podemos
  renombrar las sesiones que van quedando y no que queden solo con la hora en
  la cual se realizo la sesion". A session can carry a name; Hoy
  ("En curso" / "Recientes") and Historial show it; unnamed sessions keep the
  current date-based label ("Sesión del 29-nov").
- S2 — Historial actions. The user, verbatim: "la vista 'historial' no tiene
  ninguna accion". Tapping a Historial entry opens its detail screen; the
  detail offers rename, repeat and delete. (The detail screen exists at
  `app/session/[id].tsx`; the repro showed the entry list itself works on web
  when a session has confirmed sets.)
- S3 — Backlog P2 chosen by the user: pinned per-exercise note and
  microloading step toggle (2.5 / 1 / 0.5 kg) inside `ValueSheet`
  (`odd/tasks/backlog.md` P2).
- S4 — Web robustness: JSON export/import verified and, if broken, fixed in
  the browser (the Ajustes share-sheet path is native-oriented).
- S5 — Label typo found in repro: Historial entry reads "4 ejercicios, 1
  series" — plural not conjugated ("1 serie").

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S1 | OC (inline, touches `src/data/**`) | `sessions.name` column + migration + `renameSession` repository method + hydration + backup compat, tests first | `0636c60` |
| T2 | S1, S5 | agy | Rename affordance in Hoy (session cards) + named labels everywhere + "1 serie" typo | `c9373b7` |
| T3 | S2 | agy/OC | Historial entry → detail verified on web; rename/repeat/delete reachable from detail | `6b8c8ef` |
| T4 | S4 | OC | Playwright verify export/import on web; fix with platform split if broken | `a73c14c` |
| T5 | S3 | agy | Microloading step toggle in `ValueSheet` | `a5142b6` |
| T6 | S3 | pi+agy | Pinned per-exercise note (data + UI) | `8ce1242` |
| T2 | S1, S5 | agy | Rename affordance in Hoy (session cards) + named labels everywhere + "1 serie" typo | — |
| T3 | S2 | agy/OC | Historial entry → detail verified on web; rename/repeat/delete reachable from detail | — |
| T4 | S4 | OC | Playwright verify export/import on web; fix with platform split if broken | — |
| T5 | S3 | agy | Microloading step toggle in `ValueSheet` | — |
| T6 | S3 | pi+agy | Pinned per-exercise note (data + UI) | — |
| T7 | S1-S4 | OC | STATUS/baseline updates when the batch lands | — |

## Log

- L1 — User request (verbatim): "me gustaria ahora pasar a crear nuevas cosas
  dentro de la aplicación, que features me sugieres para ir mejorandola?,
  pense en poder ponerle nombre o renombrar lo que son las rutinas que aparecen
  en la vista 'hoy' asi podemos renombrar las sesiones que van quedando y no
  que queden solo con la hora en la que se realizo la sesión, ademas la vista
  'historial' no tiene ninguna accion no se visualiza nada aca a pesar de
  haber ya finalizado una sesión con una rutina"
- L2 — Historial repro (Playwright, chromium): create routine → start →
  confirm one set → terminate → Historial shows "Sesión del 29-nov, 4
  ejercicios, 1 serie, 160 kg" + RÉCORDS. Zero real console errors. The
  user's empty Historial is a session that never closed (dead-button era)
  and/or a session without confirmed sets (deliberate filter). Typo "1 series"
  found in the same repro.
- L3 — User selected all four proposed features: session names, Historial
  actions, backlog P2 (notes/microloading), web export/import robustness.
- L4 — 2026-11-29: the delegated `gentle-ai-worker` failed twice with a
  provider auth error before editing anything; T2 was implemented inline by
  the parent session instead (RED at type level forced by the new
  `onRename` prop, then behavioral tests).
- L5 — 2026-11-29: slice boundary. Six commits on `feat/session-names`, one
  per task: T1 `0636c60`, T2 `c9373b7`, T3 `6b8c8ef`, T4 `a73c14c`,
  T5 `a5142b6`, T6 `8ce1242`. 1299 authored lines total, each verify-green
  at commit time (last: 354 tests). Publishing decides the shape: chained PRs
  per task or one PR with a `size:exception` rationale.
