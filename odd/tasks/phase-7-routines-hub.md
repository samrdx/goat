# Phase 7 — The routines hub reads and writes the repository

**Objective:** delete the module-level array that made "Guardada" a lie and drive the hub from `RoutineRepository`, so a routine saved today is still there tomorrow.

**Base:** `samrdx/agy` at `7b33a7e` (the contract plus pi's SQLite implementation merged in).

**Out of this slice:** adding a remove affordance to the UI (no screen surfaces removal today, so `remove` stays unused until a slice that needs it), any change under `src/data/**`, the N+1 in `listRecentSessions`, program content.

## Specs

S1. `src/features/routines/routines-data.ts` stops holding saved-routine state. `savedRoutinesStore`, `getSavedRoutines()`, `saveRoutineTemplate()`, `createCustomRoutine()` and `resetSavedRoutinesForTesting()` are deleted. The module keeps the catalogue: `TRAINING_PROGRAMS`, `RoutineTemplate`, and the `ProgramLevel`/`ProgramGoal`/`ProgramEquipment` aliases.

S2. `RoutinesHub` loads saved routines from `repositories.routine.list()` through `useDatabase()`. No module state stands in for a missing repository, and `src/features/**` never imports `expo-sqlite` or `drizzle-orm`.

S3. Saving from the quick builder and saving from the program explorer both call `repositories.routine.save(...)`. A routine whose id is already stored keeps its original `createdAt`; a new routine gets `new Date().toISOString()`. Re-saving the same id must not duplicate it.

S4. The "Guardada" state in the explorer modal and the "Mis rutinas" count come from the loaded list, not from a local set that assumes a save succeeded.

S5. When the database is not ready (`status !== 'ready'`), the hub renders the catalogue and disables the save controls instead of accepting a tap that goes nowhere. A failed save leaves the draft on screen and reports nothing to the console: the routine is simply not listed.

S6. Tests with the repository mocked at `useDatabase()`: the hub renders what `list()` returns; a save calls `save()` with the right payload; remounting after a save still shows the routine (proving the list came from the repository, not from state that survived the module); a rejected `save()` leaves the list unchanged. No real SQLite in these tests.

S7. The UI gate stays green: no hex literal, no raw numeric geometry, every `Pressable` keeps role, Spanish label and kebab-case testID, targets stay at least 56px.

## Tasks

- T1 — Delete the module store, wire the hub to the repository, and rewrite the hub tests. Route: delegated to `antigravity`.

## Log

L1 — Cause: `src/features/routines/routines-data.ts:775` declared `let savedRoutinesStore: RoutineTemplate[] = []`. The hub called `setSavedRoutines(getSavedRoutines())`, so the UI showed "Guardada" while the routine lived only in the process. Verified in the 2026-10-30 stability audit (#246 in engram).

L2 — The repository landed on `samrdx/agy` through `7b33a7e` (pi's `91a1695` and `80bd71b` merged in), which is what makes this slice possible without touching `src/data/**`.

L3 — `RoutineTemplate` has no `createdAt`; `SavedRoutine` requires one. The hub supplies it at save time and preserves the stored value when re-saving the same id, so ordering never changes because of a re-save.

L4 — Device verification (2026-11-02, Pixel 7 AVD, dev client over Metro): saved "Mi rutina" from the hub, confirmed the row in the device database (`saved_routines`, `custom-routine-1793663004130`, three exercises, `createdAt` ISO), then `am force-stop` of the process, cold start, and the hub rendered "Mis rutinas (1)" with the routine and its "Iniciar rutina" control. Before this slice the same list came from module state and did not survive the process.

L5 — Known limitation from L3: the preservation reads the loaded list, so a re-save that lands before the first `list()` resolves would regenerate `createdAt`. The durable fix belongs in the repository (upsert keeps `created_at`), not in the screen.
