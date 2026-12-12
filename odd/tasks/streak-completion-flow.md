# Streak "completed" end to end: repeat keeps the routine, a flow test, rename recents

The user still saw "fui" instead of "completada" after finishing a workout.
Data fix by `pi` (branch `fix/repeat-routine` in `goat-pi`); flow test and
rename from Recientes by `agy`; Maestro flow by `opencode`. Written by the
coordinator on 2026-12-11.

## Specs

- S1 — User report and request (verbatim): "ya lo probe pero sigue sin
  cambiarse a completo, deberiamos tener un test validando este flujo donde se
  debe empezar un entrenamiento y luego finalizarlo y verificar que se vea ese
  check de completo. ademas de esto en "Recientes" se ve Sesion del 11-dic
  pero no me permite renombrarla desde esa misma vista "Hoy"."
- S2 — `repeatSession` keeps the routine: the repeated session gets the source
  session's `routineId` (today it is `null`, `session.repository.impl.ts:488`),
  so repeating a routine workout and logging a set on every exercise marks the
  day completed. A source without a routine stays without one.
- S3 — Flow test (agy), with real repositories on the in-memory SQLite test
  database and fake timers on a fixed weekday: start a session, apply a
  routine (one catalogue day and one saved routine), log one set on every
  exercise, finish the session, render `TodayScreen` and find the day label
  `<Día>, fuiste y completaste la rutina` and the counter `1 día esta semana`.
  Variants: the same through "Repetir último" (after S2); one exercise without
  a set stays `<Día>, fuiste`.
- S4 — Maestro flow (opencode), on the Android emulator, in the repo's E2E
  folder: start a workout, apply a saved routine, complete set 1 of every
  exercise, finish, assert the Hoy day label for today says "completaste la
  rutina". Runs with the existing `npm run e2e` tooling.
- S5 — Rename from Recientes (agy): a finished session in Hoy's "Recientes"
  can be renamed from Hoy with the same sheet and rules the open sessions use
  (`renameSession`), through its row's menu (56 dp target, Spanish label,
  kebab-case testID). After renaming, Recientes and Historial show the new
  name.
- S6 — Proof: each rule above has a test written RED first; `npm run verify`
  at or above the current `main` count (57 suites / 461 tests).

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S2, S6 | pi (`goat-pi`, branch `fix/repeat-routine`) | `repeatSession` copies `routineId`; repository test first | `ae81e37` |
| T2 | S3, S5, S6 | coordinator worker on `feat/navigation-v2` | End-to-end flow test in Jest and rename from Recientes | `9d14c22` |
| T3 | S4 | coordinator worker on `feat/navigation-v2` | Maestro flow for the completed streak | `9d14c22` |

Rules: read `AGENTS.md` and this file up to `## Log`; one Conventional Commit
per task in English with its tests; fill the Commit column; do not push or
open a PR; report which `S#` each commit covers.

## Log

- L1 — 2026-12-11, user report: see S1.
- L2 — 2026-12-11, coordinator on the Android emulator (main `420bdf4`):
  "Empezar entrenamiento" → "Iniciar rutina guardada" → "Completar serie 1"
  on each of the three exercises → "Terminar entrenamiento" → Hoy shows
  "Viernes, fuiste y completaste la rutina" and "1 día esta semana". The flow
  works on native for that path.
- L3 — 2026-12-11, independent verifier, reading `420bdf4` (it could not
  reach the deployed site from its sandbox): every apply path stores the
  routine (saved routine, catalogue day from Explorar, coach recommendation)
  except "Repetir último": `repeatSession` creates the session with
  `routineId: null`, so a repeated routine workout can never be completed.
  Also possible: sessions whose routine was applied on a build before #36
  (`b525be9`) keep `routine_id` NULL forever. The catalogue's exercise names
  all match the seed (0 missing), and the web database runs the same
  migration.
- L4 — 2026-12-11, coordinator: T1 by a pi subagent, committed by the
  coordinator as `ae81e37`. RED: 2 of 3 failed (repeat gave `routineId` null;
  the repeated routine day was `attended`), the null-source case already
  passed. GREEN 3/3; `npm run verify` 58 suites / 464 tests.
- L5 — 2026-12-11, coordinator: T2 and T3 done on the integration branch
  `feat/navigation-v2` by a subagent, committed as `9d14c22`. S3 drives the
  real `WorkoutScreen` and `TodayScreen` with the real provider and
  repositories on the in-memory database (only `@/data/client`, router,
  device feedback and time mocked): catalogue day, saved routine from the
  tray, «Repetir último» (Monday session repeated on Wednesday) and one
  exercise without a set (warning, «Terminar igual», «fuiste»). The flow
  tests passed on arrival because T1 was merged; the repeat test was proven to
  catch a regression by temporarily forcing `routineId: null` (it failed),
  then restored. S5: 5 RED then GREEN; the menu is the same sheet as open
  sessions, so it also offers «Eliminar entrenamiento», like Historial.
  Maestro `.maestro/streak-completed.yaml` written, run by the coordinator.
  `npm run verify` 67 suites / 578 tests.
