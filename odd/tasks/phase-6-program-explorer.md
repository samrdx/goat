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

## Tasks

- T1 — Result type, narrowed port, exact matching, no invented session, no substitution. RED via `__tests__/features/routine-application.test.ts`. Status: done.
- T2 — Callers handle the result and surface `skipped`. Status: done.
- T3 — Injectable `programs` in `RoutinesHub` and `ExploreProgramsModal`, proven by a test with a program that is not in `TRAINING_PROGRAMS`. Status: done.
- T4 — `npm run verify` and the differential check on the three shipped call paths. Status: done.

## Verification

- RED observed: all 6 cases of `routine-application.test.ts` failed against the previous engine.
- GREEN: `npx jest` — 25 suites, 116 passed. `npx biome check .` — 123 files clean. `npm run typecheck` — clean.
- Differential: the shipped catalogue still applies fully. All 40 distinct exercise names across the 19 routines match a seeded exercise by exact name, so replacing `includes()` with exact matching removes no exercise from any program. Checked with a script over `routines-data.ts` and `data/seed/exercises.ts`, not by eye.
- The only caller-visible change beyond the fixes: `WorkoutScreen` and the picker now show one alert when a routine references exercises missing from the catalogue.

## Log

L1 — User request, verbatim: "quiero un explorador de programas no me quiero aferrar a esos 3 split"

L2 — Consequence of L1: the slice stops being "trim the catalogue" and becomes "make the engine trustworthy and the catalogue extensible". The 5 programs stay; adding a sixth must not touch `routines-hub.tsx`.

L3 — Second documentation defect found while closing this slice: `odd/research/figma-fitness-reference.md` attributed three scope rules to "`AGENTS.md` §1" that `AGENTS.md` never contained (no exercise photos, no accounts, no named routines). `grep` over `AGENTS.md` returns nothing for photo, routine, account, cloud, social or ads. Scope lives in `PLAN.md` §6. Corrected in §4 (with a note), §4.1, §4.3 and §6.1.

L4 — `PLAN.md` §6 now lists the program explorer as in scope and no longer lists routines as out; only mesocycles and planned progression stay out. The same edit fixes the stale "kg/lb" claim in the Ajustes row: the app is kg-only by §12.1.
