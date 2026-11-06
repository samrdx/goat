# Phase 9 — Several open sessions, deletion and a session detail

**Objective:** Hoy lists every open session and the recent finished ones; a session can be resumed by id, deleted with honest PR recalculation, and reviewed read-only.
**Source:** `odd/proposals/hoy-sessions.md` (option (b), chosen by the owner). Base: `main` at `78567e4`. All slices are worked from the `pi` worktree by owner decision (L2).

## Specs

S1. The owner's requests, verbatim: "Varias sesiones abiertas a la vez, no una sola." / "Poder borrar una sesión completa desde Inicio, no solo terminarla." / "Máximo cinco sesiones abiertas visibles en Inicio." / "Que un entrenamiento terminado se pueda volver a abrir para revisarlo." / "Ver en Inicio la sesión que quedó a medias, con la opción de retomarla o borrarla."

S2. `SessionRepository.getById(sessionId): Promise<WorkoutSession | null>` returns the hydrated session (exercises and sets) or `null` for an unknown id.

S3. `SessionRepository.listOpenSessions(limit): Promise<WorkoutSession[]>` returns only sessions with `finished_at IS NULL`, newest first, at most `limit`, hydrated.

S4. `SessionRepository.deleteSession(sessionId): Promise<{ deleted: boolean }>` removes the session, its exercises and its sets, and in the same transaction recomputes `personal_records` for every `exerciseId` that took part: "Si no queda ninguna serie que los sostenga, el PR desaparece; si queda una mejor, se recalcula." "Sin huérfanos, sin PRs fantasma." An unknown id returns `{ deleted: false }` and changes nothing. A failure rolls back every change.

S5. A recomputed record that points to a different set takes that set's `completedAt` as `achievedAt`: the record was achieved when the set was lifted, not when something else was deleted. A record whose set survives with the same value is left untouched. Only sets of finished sessions hold a record, in `recomputeForSession` and in the rebuild alike: a set of an open session can still be corrected or deleted, and neither path rebuilds records (L7).

S6. Several sessions may be open at once: `startSession()` always opens a new session; `repeatSession()` no longer refuses while another session is open (the source must still be finished); `updateSet()` accepts a set of any open session and still rejects a set of a finished session. `getActiveSession()` keeps returning the newest open session.

S7. `WorkoutScreen({ sessionId })` loads with `getById` and falls back to `getActiveSession()` only when there is no id; `app/workout/[id].tsx` passes `useLocalSearchParams().id`. A finished session is not workable there: it shows the same empty state as no session. The exercise picker is opened for that session (`/exercise-picker?sessionId=<id>`) and adds exercises, custom exercises and routines to it, not to the newest open session. Test: two open sessions, opening the second shows the second, and the picker opened from it adds to it.

S8. Hoy: the primary CTA is always `Empezar entrenamiento`. "En curso" lists up to 5 open sessions (start time, exercise count, set count); tapping navigates to `/workout/[id]`; a 56dp `⋯` control opens a sheet with `Eliminar entrenamiento`, confirmed with real numbers: "Se borran 5 ejercicios y 12 series. No se puede deshacer." "Recientes" lists the last 5 finished (date, duration, sets, volume); tapping opens the detail. `Todavía no hay series` shows only when there is no session at all. With no open session the "En curso" block does not exist. With more than 5 open, a `Ver todas (N)` row leads to Historial, which lists the open sessions first (D1, L6). `Repetir último` shows whenever a finished session exists, even while other sessions are open (L11).

S9. `app/session/[id]` is a read-only detail: date, real duration, sets, volume, and per exercise `peso × reps` with the PR mark. Back is always visible. Nothing is editable. `Repetir` lives here (D2, L6): it opens a new session cloned from this one with `repeatSession` and navigates to `/workout/[id]`.

S10. Out of scope: editing or deleting sets of a finished session, progress charts, a model-level limit on open sessions, session notes.

## Tasks

- T1 — [S2-S6] Data: `getById`, `listOpenSessions`, `deleteSession` with PR rebuild, multi-open `startSession`/`repeatSession`/`updateSet`, in-memory SQLite tests. Route: inline. Risk: item 1. Commit: `2f9f25f` (584 lines, about half tests; one unit because the rebuild and the delete share one transaction). Independent verify: S2-S6 met; one medium defect fixed in a follow-up commit (L7).
- T2 — [S7] Session route and exercise picker by id. Route: inline. Risk: none (no layout change; screens look the same with one session). Commit: see `git log --grep "T2 (S7)"`.
- T3 — [S8] Hoy with two lists, deletion, and open sessions first in Historial (resume and delete there too, so a 6th open session is never a dead end). Route: worker. Commit: see `git log --grep "T3 (S8)"`. Design capture not run: adb unavailable.
- T4 — [S9] Session detail route and screen. Route: worker. Commit: see `git log --grep "T4 (S9)"`. Design capture not run: adb unavailable.

## Log

L1 — Owner request (2026-11-05): "empecemos a trabajar lee odd/proposals/hoy-sessions.md que esta en la rama de OC actualizanos a main si es necesario, necesito empezar a trabajar en nuevas cosas asi que comentame que tenemos pendiente y que podemos hacer"

L2 — Owner decision (2026-11-05): "listo el merged #9 me gustaria que todo lo trabajaramos desde aca desde pi, quiero ver los resultados de usar gentle-shell asi que esta sesión mantengamosla y continuemos trabajando"

L3 — Open decisions from the proposal: D1 more than 5 open sessions (recommended: a `Ver todas (N)` row into Historial with open sessions first); D2 where `Repetir` lives (recommended: the session detail, not the Hoy row). Merge order P1 → P2 → P3/P4.

L4 — Gap found while reading the code: the proposal's P1 omitted that `startSession()` returns the open session instead of creating one, `repeatSession()` throws while one is open, and `updateSet()` only accepts the newest open session. Without changing them S1's first request cannot hold, so they join T1 as S6. Hoy today only calls `startSession()` and `repeatSession()` when no session is open, so the change is invisible until T3.

L5 — Same gap in the exercise picker: `pick`, `handleCreateCustom` and `applyRoutineToActiveSession` add to `getActiveSession()`, so from session B they would write into the newest session A. S7 now covers the picker.

L6 — Owner decisions (2026-11-05): D1 "Fila 'Ver todas (N)' (Recomendado)"; D2 "En el detalle de sesión (Recomendado)".

L7 — Independent verify of `2f9f25f`: with several sessions open, a record could point at a set of a still-open session (finished 100×5, finished 110×5, open 150×5, delete the 110 session → `max_weight` 150 on the open set; correcting that set left a ghost record). Fixed by counting only sets of finished sessions; regression tests from the verifier added. Three older PR tests recomputed before closing the session, an order production never uses (`workout-screen.tsx` closes, then recomputes), and now close first.

L8 — Native review `review-0c6f8c0ae74addd8` of `78567e4..6aa2b1e` (T1-T3; lenses risk, resilience, reliability): approved and acknowledged. Non-blocking follow-ups: a failed `deleteSession` is swallowed silently in `use-session-deletion.ts:22-27`; `Empezar entrenamiento` can open two sessions on a double tap (`today-screen.tsx:81-90`); Hoy reads `listOpenSessions(100)` to count N; abandoned empty sessions accumulate until the 12 h close; the `/session/[id]` dead route is closed by T4.

L9 — Slice boundary proposal: PR 1 = T1+T2 (data and routing by id), PR 2 = T3+T4 (Hoy lists and session detail). Visual check of Hoy and the detail at three widths is pending: `design:capture` needs adb, which is not installed in this environment.


L10 — Independent verify of `origin/main..82d53a3`: S2-S6, S8, S9 met; L7 defect confirmed gone. S7 unmet: the workout screen's own routines panel (`workout-screen.tsx` `startRoutine`) applied a routine to the newest open session instead of the one on screen. Fixed by passing the session id, with a regression test. Also: "Retómalo" → "Retomalo" (voseo). Remaining advisories: silent delete failure, empty finished sessions hidden from Recientes, 100 open-session fetch cap, abandoned sessions closed by `closeAbandonedSessions` get no record recompute (pre-existing).

L11 — Owner decisions (2026-11-05): "abre los PR y dime cuando podemos ver con expo ya la app actualizada con estos cambios" / "repetir ultimo solo se repetira cuando exista una sesión previa ya cerrada" / "van en una tanda aparte" (the L10 advisories become a separate batch).

L12 — Published (owner approval L11): PR #10 `feat/phase-9-sessions-data` (T1+T2, base `main`) and PR #11 `feat/phase-9-open-sessions` (T3, T4, S7 panel fix, Repetir último; base PR #10). Device check at three widths still pending.

L13 — Native review `review-2e036b056c9ea8b7` of `6aa2b1e..35554d3` (T4, S7 panel fix, Repetir último; lenses readability, reliability): approved and acknowledged. Non-blocking follow-ups for the separate batch, all in `session-detail-screen.tsx`: `Repetir` failure and double tap (`:80-88`); a read failure shows the same state as an unknown id (`:66-68`); the open-session copy and branch (`:100-107`) point only to Inicio although Historial also resumes open sessions.
