# Phase 4 — Correct a stored set

**Objective:** a logged set can be corrected through `ValueSheet`, and the picker stops inventing a session or offering "Crear ejercicio" before the catalogue has loaded.

**Base:** `main` at `e12abba`. Antigravity works on `samrdx/agy`. No Pi task. No route change.

**Out of this slice:** reference images, bundled illustrations, user photos, named routines.

## Specs

S1. Tapping the weight or reps of a completed `SetRow` in the active workout opens `ValueSheet` with that stored value pre-loaded. "Listo" calls `repositories.session.updateSet` with only the field that changed, plus `isWarmup` when the warmup switch changed. `setNumber` and `completedAt` stay untouched. The row shows the saved values after the call returns.

S2. The draft row keeps today's behavior: it edits local draft state and sends `isWarmup` on confirm. It does not call `updateSet`.

S3. If `updateSet` throws, the row stays on the previous values and the sheet closes. Do not delete and re-log the set.

S4. The exercise picker does not call `startSession`. If there is no active session, pick and create do nothing and stay on the picker.

S5. "Crear ejercicio" is hidden until the catalogue request has settled. An empty result after that load still shows the button. A not-yet-loaded list does not.

## Tasks

- T1 — Antigravity, `samrdx/agy`, S1–S5. Done in `c5cdbcd`.
- T2 — Opencode integrated in `4516bb5`. No route edit. Focused tests: `npx jest __tests__/features/workout-screen.test.tsx __tests__/features/exercise-picker-screen.test.tsx` — 6 passed. Suite: `npm test` — 18 suites, 80 passed.
