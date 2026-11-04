# Phase 6 — Program explorer that can grow

**Objective:** the routines hub stays as a program **explorer**, not as three fixed splits, and its engine stops guessing. Adding a program becomes a data edit; matching an exercise becomes exact; nothing invents a session or an exercise.

**Base:** `main` at `2d6bfe1` plus `feat/phase-5-rest-duration`. Owner decision (L2): keep the explorer, keep the catalogue open.

**Out of this slice:** new program content, photos, progression per program, day rotation memory, named-routine persistence in SQLite.

## Specs

S1. `applyRoutineToActiveSession` never creates a session. It returns `{ status: 'applied' | 'no-active-session', added: number, skipped: string[] }` and calls `addExerciseToSession` only when a session already exists.

S2. Exercise matching is exact after normalization: trim, collapse inner whitespace, lowercase, and drop the standalone preposition `de`. `Press de banca` and `Press banca` match. `Press banca` does **not** match `Press banca inclinado`.

S3. A routine name that does not match the catalogue is returned in `skipped`. The catalogue is never substituted with an unrelated exercise, and no "add the first catalogue exercise" branch exists.

S4. Callers surface what was skipped: after applying, `WorkoutScreen` and the exercise picker show one alert naming the exercises that are not in the catalogue. A growing catalogue therefore degrades visibly, never silently.

S5. The program catalogue is injectable. `RoutinesHub` and `ExploreProgramsModal` take an optional `programs` prop that defaults to `TRAINING_PROGRAMS`, so a new program is a data edit with no hub change.

S6. `applyRoutineToActiveSession` depends only on the two repository capabilities it uses (`exercise.listAll`, `session.getActiveSession`, `session.addExerciseToSession`), not on the whole `Repositories` type.

S7. Every `TrainingProgram` carries a required `source` with a non-empty `label` and an optional `url`. A program without attribution does not compile.

S8. The shipped catalogue is a base of standard splits with explicit attribution: Starting Strength Novato, 5/3/1, PHAT, Tren Superior/Inferior 4 días, División de Arnold 6 días and Candito Linear, alongside the six project-authored programs, which are labelled `Reparto propio (Goat)` instead of borrowing an author.

S9. Every exercise name in the shipped catalogue matches a `SEED_EXERCISES` name exactly, so no shipped program can ever produce a `skipped` alert. This is enforced by a test, not by review.

S10. The explorer renders the source under each program, in muted non-interactive text: a link would need a 56dp hit target and a browser hand-off, and the point is attribution, not navigation.

## Tasks

- T1 — Result type, narrowed port, exact matching, no invented session, no substitution. RED via `__tests__/features/routine-application.test.ts`. Status: done.
- T2 — Callers handle the result and surface `skipped`. Status: done.
- T3 — Injectable `programs` in `RoutinesHub` and `ExploreProgramsModal`, proven by a test with a program that is not in `TRAINING_PROGRAMS`. Status: done.
- T4 — `npm run verify` and the differential check on the three shipped call paths. Status: done.
- T5 — Required `source` on `TrainingProgram`, attribution for the six project-authored programs, and six sourced standard splits. Status: done.
- T6 — `__tests__/features/routines-catalogue.test.ts`: source present, https-only URLs, unique ids, non-empty days, and every exercise name present in `SEED_EXERCISES`. Status: done.
- T7 — Source rendered in the explorer card with a component assertion. Status: done.

## Verification

- RED observed: all 6 cases of `routine-application.test.ts` failed against the previous engine.
- GREEN: `npx jest` — 26 suites, 120 passed. `npx biome check .` — 124 files clean. `npm run typecheck` — clean.
- Differential: the shipped catalogue still applies fully. All 40 distinct exercise names across the original 19 routines match a seeded exercise by exact name, so replacing `includes()` with exact matching removes no exercise from any program. Checked with a script over `routines-data.ts` and `data/seed/exercises.ts`, not by eye.
- Catalogue size after T5: 12 programs, 44 routines, 12 attributions. Every name resolves against the 60 seeded exercises.
- Source URLs were checked with `curl` before being committed: `jimwendler.com`, `biolayne.com` and `canditotraininghq.com` return 200. Programs whose canonical source is a book cite the book instead of a link, because `startingstrength.com`, `muscleandstrengthpyramids.com` and the GZCL wiki return 403 to automated requests and an unverifiable link is worse than no link.
- The only caller-visible change beyond the fixes: `WorkoutScreen` and the picker now show one alert when a routine references exercises missing from the catalogue.

## Log

L1 — User request, verbatim: "quiero un explorador de programas no me quiero aferrar a esos 3 split"

L2 — Consequence of L1: the slice stops being "trim the catalogue" and becomes "make the engine trustworthy and the catalogue extensible". The 5 programs stay; adding a sixth must not touch `routines-hub.tsx`.

L3 — Second documentation defect found while closing this slice: `odd/research/figma-fitness-reference.md` attributed three scope rules to "`AGENTS.md` §1" that `AGENTS.md` never contained (no exercise photos, no accounts, no named routines). `grep` over `AGENTS.md` returns nothing for photo, routine, account, cloud, social or ads. Scope lives in `PLAN.md` §6. Corrected in §4 (with a note), §4.1, §4.3 and §6.1.

L4 — `PLAN.md` §6 now lists the program explorer as in scope and no longer lists routines as out; only mesocycles and planned progression stay out. The same edit fixes the stale "kg/lb" claim in the Ajustes row: the app is kg-only by §12.1.

L5 — User request, verbatim: "arma un catalogo base de splits estandar con fuente explicita para cada uno". Implemented as S7–S10. Decision inside it: the six existing programs are not attributable to an author, so they are labelled `Reparto propio (Goat)` rather than dressed up with a borrowed citation. GZCLP was drafted and dropped: its canonical source is a subreddit wiki that answers 403 to automated requests, and citing an unverifiable URL is the same defect as the invented `AGENTS.md` rules.

## Follow-on slice — design review gate (2026-10-30)

L6 — User request, verbatim: "si, continua con eso que me comentas e integremoslo al proyecto". Implemented the native anti-slop gate instead of installing `Leonxlnx/taste-skill`, after evaluating it: it is a web art-direction skill whose gate opens a URL in Chrome, six of its ten steps need a DOM, and its house rules (no hairlines, no 9–16px radius) contradict `design/tokens/tokens.ts`. The transferable idea — capture, measure, fix, look again — is what landed.

Delivered:
- `scripts/lint-ui.mjs` — deterministic gate, R1–R4 in `docs/design-review.md`, wired into `npm run verify`.
- `scripts/design-capture.sh` — three-width capture through `adb`, with a `trap` that always resets `wm size`.
- `docs/design-review.md` — the twelve visual checks, the screen matrix, the three-round cap.
- `AGENTS.md` §6 — the gate is part of the contract for every agent.

Evidence: the gate was born with 6 real violations and they were fixed, not baselined: one hex literal in `rest-notifications.ts`, `borderTopWidth: 1` and `paddingTop: 8` in the tab layout, `borderWidth: 1` twice and `height: 1` in Ajustes. `npm run verify` now runs typecheck, Biome, the UI gate and 26 suites / 120 tests, all green.

Gap, stated plainly: `adb` is not installed on this host, so `design-capture.sh` was only verified for its failure path (`exit 1` with the install instruction). It has never produced a screenshot here.
