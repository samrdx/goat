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

- [x] **T1a — Domain + schema** (`src/domain/pr.ts`, `src/domain/volume.ts`, `src/data/schema.ts`, `src/data/db.ts`, exercise repository) — commit `29b89e6`.
- [x] **T1b — Remaining data core** (session repository, PR repository with materialization on close, idempotent 60-exercise seed, kill-recovery test) — 55 tests green across 13 suites.
- [x] **T1 — Data core** — complete. Device wiring (`src/data/client.ts`, `src/data/provider.tsx`) verified on the Pixel_7 emulator: Ajustes reports `Base local: lista` and `Ejercicios: 60`. (`pi` worktree, owner reassigned to `opencode`, surface `src/domain/**`, `src/data/**`, `drizzle/**`, `__tests__/domain/**`, `__tests__/data/**`): S1–S6. Tests: PR math, volume, repository contract against in-memory SQLite, migration from empty DB, kill-recovery. Route: inline by `opencode`. Deferred behind the UX/UI phase.
- [x] **T2 — UI primitives** (`agy` worktree, owner `antigravity`, surface `design/**`, `src/ui/**`, `src/features/**`, `__tests__/ui/**`): S7–S10. Tests: RNTL for each primitive, accessible name, touch-size assertion, tabular-nums assertion. Route: manual, user-run in the Antigravity IDE. Handoff: `odd/handoffs/agy-phase-2.md`. Orca `--agent antigravity` was attempted and failed at `agent_readiness` (the installed binary is the Electron IDE v2.0.6 with no terminal agent mode); dispatch `ctx_848844d14908` was released. Delivered via `agy -p` (Antigravity CLI, `gemini-4-argon-high`, 630 s, `--dangerously-skip-permissions`) in commit `25f8fb0`; integrated in `0945e90`.
- [ ] **T3 — Integration** (`opencode`): merge both branches, wire screens in `app/**`, run `npm run verify` plus Android emulator and iPhone Expo Go smoke. Route: inline.
- [ ] **T4 — Seam check**: run the full suite once on integrated `main` and confirm no file outside each owner's surface changed.

## Ownership rules

- `pi` never touches `src/ui/**`, `design/**` or `app/**`.
- `antigravity` never imports `expo-sqlite` or Drizzle; it codes against the repository interfaces with in-memory fakes.
- Neither owner edits `src/data/repositories/*.ts`, `src/ui/theme.ts` or `design/tokens/tokens.ts`.

## Sequence change (2026-10-24)

The user reordered the delivery: **design → development → testing → deliverable**. T1 and T3 stay open but move after the UX/UI phase. `pi` is reassigned to design-tooling research (`odd/handoffs/pi-design-tooling.md`), and its former data-core work moves to `opencode`.

Open technical question recorded for T1: `expo-sqlite` has no Node runtime, so the repository contract suite cannot execute it under Jest. The likely shape is one Drizzle schema consumed by two drivers — `expo-sqlite` in the app, `better-sqlite3` in tests — behind an injected `db` instance. Decide before writing T1.

## Review findings

1. **Fixed — arithmetic disguised as a token.** The writer defined `BORDER_WIDTH = space.xxs / space.xxs` in all six components and reused it as `flex: BORDER_WIDTH`. That is `4/4` pretending to be a design token, and it silently coupled a border width to a flex value. Added real tokens (`size.hairline = 1`, `size.activeBar = 2`) and replaced every use; `flex` is now a literal `1`.
2. **Open — `SetRow` can only increment.** Tapping weight or reps adds `+2.5` / `+1`; there is no way to correct downward, and `design/components/components.md` specifies inline steppers. Needs a decision: `SetRow` renders `Stepper`, or it gets an explicit minus control. Blocking for T3.

## Checks

- `npm run verify` green in each worktree before handing back.
- No hardcoded hex colour or raw pixel spacing in `src/ui/**`.
- Every new exported symbol has a test or a documented reason it cannot.
