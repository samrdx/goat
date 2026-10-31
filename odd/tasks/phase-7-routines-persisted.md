# Phase 7 — Saved routines that survive a restart

**Objective:** a routine the lifter saves is still there after the app is killed. Today it is a module-level array, so "Guardada" is a lie.

**Base:** `feat/phase-7-contracts`. The contract is frozen there: `src/domain/routine.ts` and `src/data/repositories/routine.repository.ts` already exist. Implement against them; do not change their shape.

**Out of this slice:** swapping the hub's module state for the repository (that is the follow-up, `agy`), any UI change, program content, the `getLastSetsForExercise` N+1.

## Specs

S1. `SavedRoutine`, `RoutineLevel`, `RoutineGoal`, `RoutineEquipment` and `RoutineRepository` are frozen on the base commit. `ProgramLevel`, `ProgramGoal` and `ProgramEquipment` in `src/features/routines/routines-data.ts` are aliases of the domain types; do not fork them.

S2. A `saved_routines` table reaches an existing database through the additive, idempotent `MIGRATIONS` array in `src/data/db.ts` (`CREATE TABLE IF NOT EXISTS`) plus the matching `sqliteTable` in `src/data/schema.ts`. Columns: `id TEXT PRIMARY KEY NOT NULL`, `name`, `subtitle`, `level`, `goal`, `equipment`, `exercise_names`, `created_at`, all `TEXT NOT NULL`. `exercise_names` is a JSON array in one text column: the list is ordered, owned by the routine, and never queried by exercise.

S3. `list()` returns every saved routine, newest first by `created_at`, with `exerciseNames` decoded from the JSON column.

S4. `save()` upserts on the primary key and returns the stored row as a `SavedRoutine`. Saving twice with the same id leaves one row.

S5. `remove()` deletes by id and does not throw when the id is missing.

S6. `Repositories` gains `routine: RoutineRepository` and `DatabaseProvider` wires `createRoutineRepository(db)`.

S7. `buildBackup` includes the new table as `savedRoutines`, and `importBackup` reads `tables.savedRoutines ?? []` so a file exported before this table existed still imports. Do not bump `BACKUP_VERSION`: the change is additive and the importer tolerates the absence.

S8. Tests against the in-memory SQLite harness cover: empty list, round trip, newest-first order, upsert without duplication, idempotent remove, and `migrate` twice still yielding one table.

S9. No file under `src/features/**` or `app/**` changes. The hub keeps using module state until the follow-up slice swaps it.

## Tasks

- T1 — Schema + migration + repository + provider wiring + backup + tests. Route: delegated to `pi`.

## Log

L1 — Cause: `src/features/routines/routines-data.ts:773` declares `let savedRoutinesStore: RoutineTemplate[] = []`. Module state dies with the process, while the UI shows "Guardada". Found during the 2026-10-30 stability audit.

L2 — User decision: delegate this and the gym feedback slice through handoffs and read the commits when they land.
