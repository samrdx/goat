# Hoy — week streak bar (days trained, routine completed)

A Monday-to-Sunday bar on Hoy showing which days the lifter trained and
whether the routine they started that day was completed. Data first by `pi`
(branch `feat/streak-data` in `goat-pi`), then the UI by `agy` after the Hoy
elapsed-time task merges. Written by the coordinator on 2026-12-09.

## Specs

- S1 — User request (verbatim): "me gustaria agregar en la pantalla principal
  un tipo de barra de racha para poder visualizar que dias he ido al gimnasio
  y si he completado la rutina del dia."
- S2 — User decisions (verbatim, chosen options):
  - Window: "La semana actual, lunes a domingo (Recomendado)": "7 puntos
    fijos; los días que faltan de la semana quedan vacíos." Preview: "L M X J
    V S D / ● ○ ◉ ○ · · · / ● fui y completé · ◉ fui · ○ no fui · · todavía
    no".
  - Attended: "Una sesión con al menos una serie (Recomendado)": "Igual que
    Recientes: una sesión vacía o abierta y abandonada no cuenta. El día es el
    de inicio de la sesión, en tu hora local."
  - Completed: "La rutina con la que empecé la sesión (Recomendado)": "La
    sesión recuerda la rutina aplicada (columna nueva en la base, migración
    aditiva y backup v2). Completa = cada ejercicio de esa rutina tiene al
    menos una serie."
  - Counter: "Sí, un dato sobrio: «3 días esta semana» (Recomendado)": "Texto
    chico con números tabulares, sin íconos ni animación de festejo."
- S3 — Data (pi). `sessions` gets a nullable `routine_id TEXT` column: in the
  `CREATE TABLE` and in the additive column migrations of `src/data/db.ts`,
  and in `src/data/schema.ts`. `WorkoutSession` gains `routineId: string |
  null`, hydrated everywhere sessions are read. Existing rows read as `null`;
  no existing data is rewritten.
- S4 — Repository contract (pi writes the interface and the implementation;
  the coordinator fixes it here):
  - `setRoutine(sessionId: string, routineId: string | null): Promise<void>`
    stores the routine applied to a session (last applied wins); unknown
    session id rejects and changes nothing.
  - `listSessionsStartedBetween(fromIso: string, toIso: string):
    Promise<WorkoutSession[]>` returns hydrated sessions with `fromIso <=
    startedAt < toIso`, any state, oldest first.
- S5 — Backup (pi). `BACKUP_VERSION` becomes 2 and the export carries
  `routine_id`. Importing a v1 backup works and leaves `routineId` null;
  importing v2 restores it; a version above 2 is still rejected with the
  existing error. Tests in `__tests__/data/backup.test.ts`.
- S6 — Pure domain (pi), `src/domain/streak.ts` (or similar):
  - local calendar day of an ISO timestamp in the device time zone;
  - the current week Monday to Sunday for a given `now`;
  - per day one status: `completed` (some session started that day has at
    least one set, has a `routineId`, the routine exists, and every exercise
    of the routine has at least one set in that same session), `attended`
    (a session started that day has at least one set, not completed),
    `missed` (a past day of this week without such a session), `upcoming`
    (today without such a session, and future days);
  - `attendedCount` = days with `attended` or `completed`.
  Exercise matching between a routine's `exerciseNames` and the session's
  exercises uses the same normalization as `applyRoutineToActiveSession`
  (`normalizeExerciseKey` in `src/features/routines/routines-data.ts:775`),
  ported to the domain as a pure function with its own tests; agy later
  switches the feature to the domain copy.
- S7 — UI (agy, after the Hoy elapsed-time branch merges): a `StreakBar` on
  Hoy, visible without scrolling at 360 dp, letters `L M X J V S D`, the four
  states drawn with tokens only (no new colors, no animation, no icons of
  celebration), and the counter `N días esta semana` (`1 día esta semana`,
  `0 días esta semana`) in tabular numbers. Accessibility label per day, for
  example `Lunes, fuiste y completaste la rutina`, `Martes, no fuiste`,
  `Jueves, todavía no`. Applying a routine to a session
  (`applyRoutineToActiveSession` and its callers) calls `setRoutine`.
- S8 — Proof: domain tests with a fixed time zone and fixed `now` covering
  Monday and Sunday boundaries, a session crossing midnight (counts on its
  start day), a session with zero sets (not attended), a routine deleted
  later (attended, not completed), a routine with one exercise missing (not
  completed); repository tests in in-memory SQLite for `setRoutine`,
  `listSessionsStartedBetween` boundaries, and the migration on a base
  created without the column; `npm run verify` green at or above 51 suites /
  384 tests.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S3, S4, S5, S8 | pi (`goat-pi`, Risk: item 1, own commit) | `routine_id` column + migration, `routineId` hydration, `setRoutine`, `listSessionsStartedBetween`, backup v2; tests first | `cfe2b63` |
| T2 | S6, S8 | pi | Pure week streak and exercise-name normalization in `src/domain/**`; tests first | `40fd5b2` |
| T3 | S7, S8 | agy (`goat-agy`, branch `feat/streak-bar`) | `StreakBar` on Hoy + `setRoutine` when a routine is applied + feature switched to the domain `normalizeExerciseKey`; tests first, design captures (see L6) | `fe42bf9` |

Allowed surface for pi in T1-T2: the `pi` surface of `AGENTS.md` §2 plus
`src/data/repositories/session.repository.ts` (the interface in S4). No
changes to `src/features/**`, `src/ui/**` or `app/**`.

Rules: read `AGENTS.md` and this file up to `## Log`; one Conventional Commit
per task in English with its tests; fill the Commit column; do not push or
open a PR; report which `S#` each commit covers.

## Log

- L1 — 2026-12-09, user request: see S1.
- L2 — 2026-12-09, coordinator exploration: no routine-of-the-day concept,
  no active program and no session-to-routine link exist. `savedRoutines`
  stores `exerciseNames` only (no target sets). `applyRoutineToActiveSession`
  adds exercises by normalized name to an open session and stores nothing
  about the routine. No repository query by date range; no helper groups
  sessions by local day. `BACKUP_VERSION = 1` and `parseBackup` rejects
  higher versions. Migrations are inline SQL in `src/data/db.ts` (there is no
  `drizzle/` folder). Research marks "streak flames" and celebration modals as
  rejected, so the bar stays factual.
- L3 — 2026-12-09, user decisions: see S2.
- L4 — 2026-12-09, coordinator: T1 (`cfe2b63`, +362/−5) and T2 (`40fd5b2`,
  +494) were written by a pi subagent and committed by the coordinator,
  because the subagent may not commit. Making `routineId` required broke 26
  `WorkoutSession` fixtures outside pi's surface; the coordinator authorized
  only adding `routineId: null` to nine test files under `__tests__/app` and
  `__tests__/features` (inside T1). `npm run verify`: 54 suites / 426 tests.
  Interpretations by pi, accepted for review: `buildWeekStreak({ now,
  timeZone?, sessions, routines, exerciseNames })` takes an exercise-id-to-name
  record because sessions only carry exercise ids (agy builds it from the
  catalogue); a routine with no exercises counts as completed when the session
  has a set; warm-up sets count; the domain name normalization pins the same
  rule as the private `normalizeExerciseKey` by examples, not by a parity
  test.
- L5 — 2026-12-09, coordinator: the independent verifier passed S3-S6 and S8
  (migration run three times on a base built by `bc3ea6b`'s code: rows
  unchanged plus `routine_id` null; `setRoutine` on an unknown id leaves the
  file byte-identical; v1/v2/v3 import behavior; T1 alone typechecks and
  passes). Native review `review-4c6d7aa8cabe8afa` approved with one advisory,
  R3-001: the domain `normalizeExerciseKey` copy has no parity test with the
  private one in `routines-data.ts`. T3 closes it by switching the feature to
  the domain function. The verifier also found that a future day holding a
  session showed `attended`; fixed test-first by the coordinator in
  `fix(domain): keep future days upcoming in the week streak`. `npm run
  verify`: 54 suites / 427 tests.
- L6 — 2026-12-11, coordinator: T1 and T2 merged as #32 (`a96ecaf`) and #33
  (`1690f75`); the Hoy elapsed-time task merged as #35 (`df95552`). T3 starts
  on branch `feat/streak-bar` in `goat-agy` from `df95552`. What agy builds on:
  - `repositories.session.listSessionsStartedBetween(fromIso, toIso)` for the
    week (from local Monday 00:00 to the next Monday 00:00, as ISO);
    `repositories.session.setRoutine(sessionId, routineId)`;
    `repositories.routine.list()` for saved routines;
    `repositories.exercise.listAll()` to build the `exerciseNames` record
    (exercise id to name).
  - `buildWeekStreak({ now, sessions, routines, exerciseNames })` and
    `weekDays(now)` from `src/domain/streak.ts`; `routines` takes
    `SavedRoutine[]`. A session can also start from a catalogue template
    (`RoutineTemplate` in `routines-data.ts`, no `createdAt`): pass saved
    routines plus the catalogue templates mapped to the same shape, so a
    template routine can complete too.
  - `applyRoutineToActiveSession` (`src/features/routines/routines-data.ts:814`)
    calls `setRoutine(session id, routine.id)` after adding the exercises, and
    its private `normalizeExerciseKey` is replaced by the domain export
    `normalizeExerciseKey` from `src/domain/exercise-name.ts` (closes review
    finding R3-001: one rule, no copy).
  - The bar loads with the rest of Hoy in `load()` and refreshes on focus, like
    the other sections. Placement: visible without scrolling at 360 dp, above
    "En curso"; agy decides the exact spot with the captures.
  Proof for T3: component tests for the four states, the letters, the counter
  (`0 días esta semana`, `1 día esta semana`, `3 días esta semana`) and the
  per-day accessibility labels; a test that applying a routine stores it on
  the session; Hoy and routines tests still pass; `npm run verify` at or above
  56 suites / 451 tests; `npm run design:capture -- hoy` at 360/411/480 dp.
- L7 — 2026-12-11, coordinator: T3 by agy (`fe42bf9`), `npm run verify` 57
  suites / 455 tests; seen on the emulator above "En curso" with correct
  states for Friday 11 (Monday-Thursday missed, Friday-Sunday upcoming). The
  independent verifier passed the UI, `setRoutine` on apply (R3-001 closed),
  the tests and the captures, and found that the streak reads shared Hoy's
  `Promise.all`: one failing streak read emptied "En curso" and "Recientes"
  and showed the false empty state. Fixed test-first by the coordinator in
  `fix(today): keep Hoy's sessions when the week streak fails to load` (three
  RED tests, then GREEN; verify 57 suites / 458 tests). Advisory left as is:
  if `addExerciseToSession` fails midway, the routine is not stored on the
  session; the captures only show "no fui" and "todavía no".
