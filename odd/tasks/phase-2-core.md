# Phase 2 — Local Data Core & UI Primitives (parallel)

**Objective:** build the offline data core (SQLite + Drizzle + domain logic) in the `pi` worktree and the six UI primitives in the `agy` worktree, in parallel, against the contracts frozen on `main`.

**Branch / delivery:** `main` ← `samrdx/pi` (`feat/data-core`) and `samrdx/agy` (`feat/ui-primitives`); integration by `opencode`. Strategy: `ask-on-risk`.

**Test runner:** `npm run verify` (`tsc --noEmit` + `biome check` + `jest`). `jest-expo` + `@testing-library/react-native` are installed.

## Specs

- **S1** — SQLite schema via Drizzle with tables `exercises`, `sessions`, `session_exercises`, `sets`, `personal_records`, `settings`. Weights are stored **only** as `weight_kg` (`REAL`, not null). Indexes on `sets.session_exercise_id` and `sets.completed_at`.
- **S2** — Migrations are additive and versioned. Never edit an applied migration.
- **S3** — Implement `ExerciseRepository`, `SessionRepository` and `PrRepository` exactly as frozen in `src/data/repositories/*.ts`. Any signature change stops the task and asks the parent; the interface lives on `main` and only `opencode` edits it.
- **S4** — Domain logic in `src/domain/pr.ts` and `src/domain/volume.ts`:
  - Epley 1RM estimate: `weightKg * (1 + reps / 30)`.
  - PR kinds: `max_weight` (heaviest completed set), `max_reps_at_weight` (most reps at a given weight), `best_1rm_estimate` (highest Epley value).
  - `personal_records` is materialized on session close, not computed per render.
- **S5** — The active session is persisted from the first logged set. Killing the app and reopening must return the same active session with all its sets.
- **S6** — Seed catalogue of 60 exercises with `name`, `primaryMuscle`, `equipment`, seeded idempotently (re-running must not duplicate).
- **S7** — Implement `Button`, `Card`, `Stepper`, `SetRow`, `RestTimer`, `PRBadge` exactly as specified in `design/components/components.md`, importing every value from `src/ui/theme.ts`.
- **S8** — Every interactive element in a primitive carries `accessibilityRole`, a Spanish `accessibilityLabel`, and a `testID` following `{component}-{element}` (`set-row-weight-{n}`, `set-row-check-{n}`, `rest-timer-skip`, `pr-badge-value`).
- **S9** — Numeric text always renders with `fontVariant: ['tabular-nums']` and colour `color.ink`. The neon `accent` is never body text.
- **S10** — No control below `size.touchMin` (56). `SetRow` height is `size.setRow` (64).

## Tasks

- [ ] **T1 — Data core** (`pi` worktree, owner `pi`, surface `src/domain/**`, `src/data/**`, `drizzle/**`, `__tests__/domain/**`, `__tests__/data/**`): S1–S6. Tests: PR math, volume, repository contract against in-memory SQLite, migration from empty DB, kill-recovery. Route: manual, user-run.
- [ ] **T2 — UI primitives** (`agy` worktree, owner `antigravity`, surface `design/**`, `src/ui/**`, `src/features/**`, `__tests__/ui/**`): S7–S10. Tests: RNTL for each primitive, accessible name, touch-size assertion, tabular-nums assertion. Route: manual, user-run in the Antigravity IDE. Handoff: `odd/handoffs/agy-phase-2.md`. Orca `--agent antigravity` was attempted and failed at `agent_readiness` (the installed binary is the Electron IDE v2.0.6 with no terminal agent mode); dispatch `ctx_848844d14908` was released.
- [ ] **T3 — Integration** (`opencode`): merge both branches, wire screens in `app/**`, run `npm run verify` plus Android emulator and iPhone Expo Go smoke. Route: inline.
- [ ] **T4 — Seam check**: run the full suite once on integrated `main` and confirm no file outside each owner's surface changed.

## Ownership rules

- `pi` never touches `src/ui/**`, `design/**` or `app/**`.
- `antigravity` never imports `expo-sqlite` or Drizzle; it codes against the repository interfaces with in-memory fakes.
- Neither owner edits `src/data/repositories/*.ts`, `src/ui/theme.ts` or `design/tokens/tokens.ts`.

## Checks

- `npm run verify` green in each worktree before handing back.
- No hardcoded hex colour or raw pixel spacing in `src/ui/**`.
- Every new exported symbol has a test or a documented reason it cannot.
