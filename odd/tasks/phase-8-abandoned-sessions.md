# Phase 8 — Sessions end when the last set lands, not when someone remembers

**Objective:** a session left open for days stops being "in progress", and a completed session reports the time actually worked instead of the time until the lifter tapped "Terminar".

**Base:** `feat/phase-7-contracts` after the routines hub merge.

**Evidence:** on the Pixel 7 emulator the active session was 96 h old, and the history listed sessions of 23 h 7 min, 22 h 20 min and 74 h 16 min, plus entries with zero sets. `getActiveSession()` returned any row with `finished_at IS NULL` regardless of age, and duration was `finished_at - started_at`.

## Specs

S1. `src/domain/session.ts` owns the rule: `sessionActivityAt` (last logged set, or the start when nothing was logged), `sessionDurationMinutes` (start to activity, never negative), `isIdleBeyond` and `isSessionAbandoned`. `ABANDONED_SESSION_IDLE_HOURS` is 12.

S2. `SessionRepository.closeAbandonedSessions(idleHours)` closes every open session whose activity is `idleHours` or older, setting `finished_at` to that activity, never to `now`. It reports `{ closed, discarded }`.

S3. A session with no logged set that is closed this way is **removed**, not kept: an empty row would only reappear in the history as a zero-set entry. `onDelete: cascade` removes its exercises; no logged set is ever deleted.

S4. A session younger than the threshold is untouched, and a session that was already closed is untouched.

S5. `DatabaseProvider` runs `closeAbandonedSessions(ABANDONED_SESSION_IDLE_HOURS)` once after migrations and before the UI sees `status: 'ready'`, so Hoy can never offer to resume a ghost session.

S6. The history screen reports `sessionDurationMinutes` and hides finished sessions with no logged set. It does not delete them: display and data are separate decisions.

S7. Tests: the domain rule (activity, duration, threshold, unreadable timestamps), the repository against in-memory SQLite (closing at the last set, untouched recent and closed sessions, discarding empty ones, `getActiveSession` returning null afterwards), and the history screen (15 min instead of 96 h, zero-set session hidden).

S8. No migration, no schema change, no new dependency. `npm run verify` stays green.

## Tasks

- T1 — Domain rule, repository method, provider wiring, tests. Route: inline.
- T2 — History screen duration and filter with tests. Route: inline.

## Log

L1 — Device evidence: session `5763:44` (96 h) active, history entries of 23 h 7 min, 22 h 20 min and 74 h 16 min with zero-set rows as well. Captured 2026-11-02 on the Pixel 7 AVD.

L2 — User decision (2026-11-02): threshold 12 h, silent automatic close, no prompt. Duration always measured from the last logged set, and a session with no set never enters the history.

L3 — The 12 h threshold is a constant in `src/domain/session.ts`, not a setting. If the owner ever runs two sessions in one day separated by more than 12 h the constant is wrong; nothing else depends on it.
