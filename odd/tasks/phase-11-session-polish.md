# Phase 11 — Session polish (phase 9 and 10 follow-ups)

**Objective:** close the four non-blocking findings of phase 10's review (`odd/tasks/phase-10-session-hardening.md` L3, L4) and the silent set-save failure already listed in `odd/STATUS.md`.
**Base:** `main` at `4ba928e`. Branch `feat/phase-11-session-polish`, worked from the `pi` worktree.

## Specs

S1. `SessionRepository.listFinishedSessions(limit): Promise<WorkoutSession[]>` returns only sessions with `finished_at IS NOT NULL`, newest first, at most `limit`, hydrated. Hoy reads `listFinishedSessions(RECENT_VISIBLE)` for "Recientes" and for `Repetir último`, and no longer widens `listRecentSessions` by the number of open sessions. Historial reads `listFinishedSessions(SESSION_LIMIT)`. `listRecentSessions` keeps its contract.

S2. `Repetir último` on Hoy guards with a `useRef` so two presses in the same frame open one session, and a failure raises `Alert.alert('No se pudo repetir el entrenamiento', 'Volvé a intentarlo.')`, the same copy as the session detail; the button works again afterwards.

S3. `closeAbandonedSessions` decides which sessions are idle before writing, and opens its transaction only when there is at least one session to close or discard. With sessions open but none idle it returns `{ closed: [], discarded: [] }` and starts no transaction.

S4. A rollback that fails because SQLite already rolled back never masks the original error: the caller sees the error that caused the rollback. `deleteSession`, `repeatSession` and `closeAbandonedSessions` share one helper for BEGIN/COMMIT/ROLLBACK.

S5. When saving a logged set fails, the lifter sees `Alert.alert('No se pudo guardar la serie', 'Volvé a intentarlo.')` and the draft keeps its values, the rest timer does not start, and no haptic fires. Today the failure returns in silence (`workout-screen.tsx:154`).

S6. Every change ships with tests that observe RED first. `npm run verify` stays green.

## Tasks

- T1 — [S1 data, S3, S4] `listFinishedSessions`, transaction helper (quiet rollback), idle-first transaction, in-memory SQLite tests. Route: inline. Commit: see `git log --grep "T1 (S1, S3, S4)"`.
- T2 — [S1 UI, S2] Hoy and Historial use `listFinishedSessions`; `Repetir último` guard and alert. The two tests that pinned the old widening now pin the finished-only read. Route: inline. Commit: see `git log --grep "T2 (S1, S2)"`.
- T3 — [S5] Set-save alert on the workout screen. Route: inline. Commit: see `git log --grep "T3 (S5)"`.

## Log

L1 — Owner request (2026-11-05): "vamos con los cuatro de la sección A y luego seguimos con el fallo silencioso", over the list in this session: Hoy's recent read, `Repetir último` guard and alert, the startup transaction, the masked rollback error, and then the silent set-save failure.

L2 — S4 uses the `RAISE(ROLLBACK, ...)` trigger to prove the original message reaches the caller, because that is the case where SQLite has already ended the transaction.

L3 — Independent verify of `84ba072`: S1-S6 met, no blockers. Its rollback matrix (six trigger cases across `deleteSession`, `repeatSession`, `closeAbandonedSessions`, each asserting the original message, no open transaction, every table identical, and a successful retry) is now committed. Advisories left open: Hoy and Historial read exactly 5 or 20 finished sessions and then drop the empty ones, so an empty finished session takes a visible slot (new, by spec); the transaction helper swallows every ROLLBACK error, not only "no transaction is active" (pre-existing, and a stuck transaction still fails loudly on the next write); a COMMIT failure was not probed.

L4 — Native review `review-b70b66af04693db3` (lenses risk, resilience, reliability) started and left `unavailable`: the reviewer relay failed with `Claude quota exceeded — session limit, resets 02:30 (America/Santiago)`, before any lens submitted. STATUS still offers the same three bound slots, so it can be collected after the reset without a new lineage. No acknowledgement was issued and no authority was burned. Delivery stays a human decision under ordinary repository policy.
