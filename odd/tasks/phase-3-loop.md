# Phase 3 — Close the loop

**Objective:** make a finished workout repeatable in one tap, make a logged set correctable, and give each exercise a real detail screen. No reference images in this slice.

**Branch:** `main` at `8183c08`. Pi works on `samrdx/pi`. Antigravity works on `samrdx/agy`. Opencode integrates on `main`.

**Delivery:** three disjoint units. Pi and Antigravity run in parallel. Opencode wires routes after both land.

## Why this slice

The app can log a workout. It still cannot repeat one, cannot correct a set that is already stored, and `app/exercise/[id].tsx` is still a placeholder. Reference images have no column, no asset, and no screen to hang from. They wait.

## Specs

S1. `SessionRepository.repeatSession(sourceSessionId: string): Promise<WorkoutSession>` clones the source session's exercises, in `position` order, into a new active session. It copies no sets. One transaction. Throws if an active session already exists. Throws if the source is missing or still open (`finishedAt` is null).

S2. `SessionRepository.updateSet(setId: string, patch: { weightKg?: number; reps?: number; isWarmup?: boolean }): Promise<WorkoutSet>` updates only those fields on a set that belongs to the active session. It keeps `setNumber` and `completedAt`. Throws if the set is missing or its session is already finished.

S3. Pi may add only those two signatures to `src/data/repositories/session.repository.ts`. No other interface edit.

S4. Confirming a set sends `isWarmup` from a switch inside `ValueSheet`. The switch is at least 56px, uses tokens, and is not an accent fill. Existing `ValueSheet` callers keep working when the new props are omitted.

S5. The exercise picker, when the filtered list is empty, offers "Crear ejercicio". The lifter enters a name and picks muscle and equipment. It calls the existing `createCustom`. No new repository method.

S6. `ExerciseDetailScreen` lives in `src/features/exercises/exercise-detail-screen.tsx`. It loads `exercise.getById`, `pr.listByExercise`, and `session.getLastSetsForExercise(id, 20)`. It shows name, muscle, equipment, records, and recent sets with `completedAt`. Numbers use `fontVariant: ['tabular-nums']`. No image.

S7. The workout exercise title navigates to `/exercise/${exerciseId}`. Antigravity does not edit `app/**`. Opencode points `app/exercise/[id].tsx` at `ExerciseDetailScreen` on integration, and keeps the stack header back control.

S8. Opencode adds "Repetir último" on Hoy. It calls `repeatSession` with the most recent finished session and routes into the new active session. It does not start a second active session.

## Out of this slice

Reference images, bundled illustrations, and user photos. Animated exercise media stays rejected. Named routines stay rejected.

## Tasks

- T1 — Pi, delegated, S1–S3. Done in `19348e7`, merged as `bc472ca`.
- T2 — Antigravity, delegated, S4–S7 (feature component and title link only). Done in `59faea2`, merged as `e837079`.
- T3 — Opencode, inline, S7 route swap and S8. Done in `04283a6`. Focused tests: `npx jest __tests__/app/today-screen.test.tsx __tests__/features/exercise-detail-screen.test.tsx __tests__/data/data-core.test.ts` — 25 passed. Suite: `npm test` — 18 suites, 76 passed.

## Log

L1. User asked to organize the next three tasks and hand prompts to Pi and Antigravity. Reference images were deferred.
L2. 2026-10-27. Both agent commits landed. Opencode merged them and wired the exercise route plus "Repetir último" on Hoy. Repeat stays hidden while a session is active.
L3. 2026-10-28. PR #1 merged to `main` as `e12abba`. Local `main`, `samrdx/pi`, and `samrdx/agy` were fast-forwarded to that commit. Stored-set correction is still UI-only debt: `updateSet` exists, completed rows do not call it.
