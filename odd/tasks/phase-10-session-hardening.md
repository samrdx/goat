# Phase 10 — Session hardening (phase 9 follow-ups)

**Objective:** close the non-blocking findings of phase 9's verification and native reviews (`odd/tasks/phase-9-open-sessions.md` L10, L13).
**Base:** `main` at `8b6e0bc`. Branch `feat/phase-10-session-hardening`, worked from the `pi` worktree.

## Specs

S1. A failed `deleteSession` from Hoy or Historial tells the lifter: an alert titled `No se pudo eliminar el entrenamiento` with the body `Volvé a intentarlo.`. The row stays, the lists reload, nothing else changes. Today the failure is swallowed (`use-session-deletion.ts:22-27`).

S2. `Empezar entrenamiento` on Hoy and `Repetir` on the session detail start at most one session per press burst: a second press while the first is in flight does nothing. The guard must hold within a single frame (a ref, not only React state). Today `start` (`today-screen.tsx:80-89`) and `repeat` (`session-detail-screen.tsx:80-91`) guard with state only.

S3. A failed `Repetir` on the session detail tells the lifter: an alert titled `No se pudo repetir el entrenamiento` with the body `Volvé a intentarlo.`; it stays on the detail and the button works again.

S4. The session detail tells a read failure apart from an unknown id: an unknown id keeps `No encontramos este entrenamiento` / `Puede que se haya borrado.`; a failed read shows `No pudimos abrir este entrenamiento` / `Volvé a intentarlo más tarde.`. Both keep `Volver`.

S5. The open-session state on the detail names both places that resume it: `Retomalo desde Inicio o Historial; acá se revisan los terminados.`

S6. `SessionRepository.countOpenSessions(): Promise<number>` returns how many sessions have `finished_at IS NULL`. Hoy uses it for `Ver todas (N)` and reads only `listOpenSessions(5)`; the 100-session read cap goes away. Historial lists every open session (`listOpenSessions` with the count as limit).

S7. `closeAbandonedSessions` rebuilds the personal records of the exercises of every session it closes, in the same pass, so an abandoned session's best sets count as records from the moment it is closed (only finished sessions hold records, phase 9 S5). Sessions it discards have no sets and need no rebuild.

S8. Every change ships with tests that observe RED first. `npm run verify` stays green.

## Tasks

- T1 — [S6 data, S7] `countOpenSessions`, abandoned-close record rebuild (close and rebuild share one transaction), in-memory SQLite tests. Route: worker. Commit: see `git log --grep "T1 (S6, S7)"`.
- T2 — [S1-S5] UI alerts, ref guards, detail states and copy, RNTL tests. Route: worker. Commit: see `git log --grep "T2 (S1-S5)"`. Any throw while loading the detail counts as a read failure (S4).
- T3 — [S6 UI] Hoy and Historial use `countOpenSessions`. Route: inline. Commit: see `git log --grep "T3 (S6)"`.

## Log

L1 — Owner request (2026-11-05): "si continuemos con esa tanda de problemas menores", answering the list: alert on failed delete and Repetir; no double session on a double tap of `Empezar entrenamiento` or `Repetir`; read failure vs unknown id in the detail; open-session copy naming Historial; open-session count without the 100 cap; record rebuild when an abandoned session is closed.

L2 — Copy uses voseo to match phase 9 (`Retomalo`, `acá`).

L3 — Independent verify of `1db0eff`: S1-S8 met, no blockers. Its S7 probes (rollback leaves every table identical, untouched records, open sets ignored, zero limit) are now regression tests. Unused `starting` state removed from Hoy. Open advisories for a later batch: Hoy's recent list still reads every open session through `listRecentSessions(openCount + 5)` (needs a finished-only query); `Repetir último` on Hoy has the state-only guard and no failure alert; a ROLLBACK after SQLite already rolled back hides the original error (same pattern as `deleteSession`, pre-existing).

L4 — Native review `review-951465bdf3be7661` of `8b6e0bc..bd946b8` (lenses risk, resilience, reliability): approved and acknowledged. Non-blocking follow-ups: `closeAbandonedSessions` opens its transaction whenever any session is open, even when none is idle (`session.repository.impl.ts:218-220`); select the idle sessions first and open the transaction only when there is something to close, so a nested BEGIN can never happen if the method is ever called outside startup. A ROLLBACK after SQLite already rolled back masks the original error (`:249-251`, pre-existing pattern). Hoy's recent list reads every open session (`today-screen.tsx:53`, also in L3).
