# Finished sessions disappear: unlogged sets, limits and no warning

Sessions the lifter believed they trained in were finished with zero logged
sets, so Hoy, Historial and the streak hid them. Data part by `pi` (branch
`fix/finished-sessions` in `goat-pi`), UI part by `agy` after the streak bar
merges. Written by the coordinator on 2026-12-11.

## Specs

- S1 — User report (verbatim): "al cerrar una sesion esta no se ve reflejada
  en el dia de rachas, ademas de esto la vista de historial no esta trayendo
  las sesiones previas cerradas, al abrir un entrenamiento y no terminar se
  reflejan en "Hoy" pero al finalizarlas no se muestran en el historial". Seen
  on the Android emulator. Asked whether they logged sets, the user answered
  (verbatim): "Sí, registré series y no se guardaron".
- S2 — Evidence (L2): the emulator database had four finished sessions and
  zero rows in `sets`; the last one had a routine applied and four exercises.
  Logging a set by tapping the row's check does save it. An unconfirmed set
  row shows a prefilled `20 kg × 8 reps` draft and a check icon inside an
  accent-outlined button, which reads as already done; only tapping it logs
  the set.
- S3 — Data (pi): `listFinishedSessions(limit)` and `listRecentSessions(limit)`
  return only sessions with at least one logged set, filtered in SQL (for
  example `EXISTS` over `sets` joined to `session_exercises`) so `LIMIT`
  counts only visible sessions. Empty finished sessions never push older real
  sessions out of Hoy's "Recientes" (5) or Historial (20). If any caller needs
  empty sessions, say so in the report instead of breaking it.
- S4 — Finishing a session that leaves work unlogged (agy). User decisions
  (verbatim, chosen options): "Mantener la regla y avisar al cerrar
  (Recomendado)": "Al terminar una sesión sin series, un aviso: «Esta sesión
  no tiene series: no va a aparecer en Historial ni en la racha», con opción
  de volver a registrar. Historial sigue siendo sólo de entrenamientos
  reales." and, for a session with a routine, "Mantener: una serie por
  ejercicio (Recomendado)": "La regla queda; al terminar te avisa qué falta:
  «Te faltan series en Sentadilla trasera y Remo con barra», con opción de
  volver. Y una serie pendiente ya no parece hecha." Preview: "Terminar
  entrenamiento / Te faltan series en: / · Sentadilla trasera / · Remo con
  barra / [Volver a registrar]  [Terminar igual]". So, on "Terminar
  entrenamiento": zero sets in the session shows the first message; a session
  with a routine where some routine exercise has no set lists those
  exercises; otherwise it finishes as today. "Volver a registrar" keeps the
  session open on the workout screen; "Terminar igual" finishes it. Uses the
  app's alert layer (`src/ui/app-alert.ts` / `app-alert.web.ts`) so it works
  on web too.
- S5 — Set row state (agy): an unconfirmed set must not look done. The
  confirm control of an unlogged row is visually distinct from a logged one
  (for example no check glyph or a muted one until confirmed, a visible
  "pendiente" state), keeping the 56 dp targets and the `SetRow` rules of
  `AGENTS.md` §7 and `docs/design-review.md`. Logged and unlogged rows keep
  their current accessibility labels ("Completar serie N" / "Serie N
  completada").
- S6 — Hoy's "Repetir último" uses the same visible list as "Recientes"
  (`lastFinishedId` today comes from the unfiltered first finished session).
- S7 — Proof: repository test where one real finished session plus five
  empty finished ones still returns the real one within `limit 5` (written
  RED first); UI tests for the zero-set warning (both choices), for the
  unconfirmed vs confirmed row visuals and for "Repetir último"; `npm run
  verify` at or above the current `main` count; capture of the workout screen
  at 360/411/480 dp with unconfirmed and confirmed rows.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S3, S7 | pi (`goat-pi`, branch `fix/finished-sessions`) | SQL filter for finished/recent sessions with at least one set; tests first | `b477a06` |
| T2 | S4, S5, S6, S7 | agy (`goat-agy`, branch `fix/finish-warning`) | Zero-set finish warning, unconfirmed row visuals, "Repetir último" source; tests first; captures | `9c8dca2` |

Allowed surface for pi in T1: the `pi` surface of `AGENTS.md` §2 plus
`src/data/repositories/session.repository.ts` (doc comments only if the
contract wording changes).

Rules: read `AGENTS.md` and this file up to `## Log`; one Conventional Commit
per task in English with its tests; fill the Commit column; do not push or
open a PR; report which `S#` each commit covers.

## Log

- L1 — 2026-12-11, user report and answer: see S1.
- L2 — 2026-12-11, coordinator: copied the emulator database
  (`files/SQLite/goat.db` with its WAL): `sessions` has `routine_id` (the
  migration ran), four sessions finished at 20:46-20:47, `select count(*)
  from sets` = 0. On the emulator, starting a session from a saved routine
  and tapping "Completar serie 1" stored one set (`count(*)` = 1), so logging
  works; the unlogged rows show a check icon in an accent-outlined box. An
  independent verifier reproduced in Jest (in-memory SQLite): a finished
  session with one set is listed and counted by the streak; with zero sets it
  is hidden by `history-screen.tsx:49`, `today-screen.tsx:59-61` and
  `streak.ts` `hasSet`; and five empty finished sessions push a real one out
  of `listFinishedSessions(5)` because the UI filters after the `LIMIT`. The
  streak bar branch does not touch any of these data paths (pre-existing on
  `main`).
- L3 — 2026-12-11, verifier side note, out of scope: the Metro dev server on
  `:8081` serves `wa-sqlite.wasm` as `font/ttf` bytes, so the web database
  does not open in development ("Error de base"); the Pages build is not
  affected.
- L4 — 2026-12-11, user, after finishing on the emulator the session the
  coordinator left open (verbatim): "en el emulador acabo de completar el
  entrenamiento que dejaste en vivo y al cerrarlo se marco la racha como
  "fui" y enrealidad deberia aparecer completada por que ya se completo una
  sesión durante el dia de hoy". The database showed "Mi rutina" with one set
  on Press banca and zero on Sentadilla trasera and Remo con barra, so the
  day is "attended" under the streak rule. The user kept the rule and asked
  for the finish warning that lists what is missing (S4 rewritten).
- L5 — 2026-12-11, coordinator: T1 by a pi subagent, committed by the
  coordinator. RED: 3 failed (five empty sessions filled
  `listRecentSessions(5)`, the newest empty one was in
  `listFinishedSessions`). GREEN with an `EXISTS` predicate over indexed
  `sets`/`session_exercises`; `npm run verify` 56 suites / 454 tests. Existing
  data tests that used `listRecentSessions` to read empty or open sessions now
  log a set first or read through `listOpenSessions` /
  `listSessionsStartedBetween`. Callers: Hoy (`listFinishedSessions(5)`, also
  the source of "Repetir último") and Historial (`listFinishedSessions(20)`);
  no screen calls `listRecentSessions`. S6 is solved on the data side.
- L6 — 2026-12-11, coordinator: T1 merged as #37 (`420bdf4`) and the streak
  bar as #36 (`b525be9`). T2 starts in `goat-agy` on branch
  `fix/finish-warning` from `420bdf4`. Where to look: "Terminar
  entrenamiento" and `finish()` in `src/features/workout/workout-screen.tsx`;
  the set row and its confirm control in `src/ui/components/SetRow.tsx` (draft
  values come from `workout-screen.tsx:42-44`); the session's `routineId`
  plus `repositories.routine.list()` and the catalogue templates
  (`CATALOGUE_ROUTINES` in `routines-data.ts`) to know which routine exercises
  have no set, matched with `normalizeExerciseKey` from
  `src/domain/exercise-name.ts`; the alert layer in `src/ui/app-alert.ts` /
  `app-alert.web.ts`. "Repetir último" (S6) is already consistent after T1,
  so T2 only needs a test that pins it. Allowed surface: the `agy` surface of
  `AGENTS.md` §2 plus `__tests__/app/today-screen.test.tsx`.
- L7 — 2026-12-11, coordinator: T2 by an agy subagent, committed by the
  coordinator as `9c8dca2`. RED then GREEN: finish warning (3 RED, 6 tests),
  SetRow pending look (unlogged rows: empty box, no check glyph, no accent
  border), "Repetir último" from the visible Recientes list (2 RED).
  `npm run verify` 58 suites / 470 tests. Captures of pending vs logged rows
  at 360/411/480 dp (density-based, because `design:capture` crops on this
  emulator) judged distinct at every width. A failed routine lookup never
  blocks finishing.
