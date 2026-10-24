# Handoff — Phase 2, T1 (Data Core)

**Who runs this:** you, in the Pi app/terminal, inside the `pi` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/pi`
**Branch:** `samrdx/pi`
**Spec:** `/home/samrdx/orca/workspaces/goat/pi/odd/tasks/phase-2-core.md` — read it fully, then T1 and S1–S6.

---

Paste this into Pi:

```text
You are the data-core owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/pi on branch samrdx/pi.

Read these files before writing anything:
- odd/tasks/phase-2-core.md (read until ## Tasks; your scope is T1 and S1-S6)
- AGENTS.md (section 2: your allowed edit surface; section 6: testing contract)
- src/domain/types.ts
- src/data/repositories/exercise.repository.ts
- src/data/repositories/session.repository.ts
- src/data/repositories/pr.repository.ts
- PLAN.md section 5 (data model) and section 7 (UX invariants)

Allowed edit surface (nothing outside this):
src/domain/**
src/data/**
drizzle/**
__tests__/domain/**
__tests__/data/**

Never edit: src/ui/**, design/**, app/**, src/data/repositories/*.ts (the
interfaces are frozen on main), package.json, tsconfig.json.

Deliver S1-S6:
S1 Drizzle SQLite schema: exercises, sessions, session_exercises, sets,
   personal_records, settings. weight_kg only, REAL not null. Indexes on
   sets.session_exercise_id and sets.completed_at.
S2 Additive versioned migrations. Never edit an applied migration.
S3 Implement the three frozen repository interfaces with expo-sqlite.
S4 src/domain/pr.ts and src/domain/volume.ts: Epley 1rm =
   weightKg * (1 + reps / 30); PR kinds max_weight, max_reps_at_weight,
   best_1rm_estimate; PRs materialized on session close.
S5 Active session persisted from the first set and recovered after a kill.
S6 60-exercise seed, idempotent (re-running must not duplicate).

Testing (S1-S6 each needs a real test, RED before GREEN):
- __tests__/domain/pr.test.ts: 1RM math and all three PR kinds.
- __tests__/domain/volume.test.ts: volume aggregation.
- __tests__/data/repository-contract.test.ts: one shared suite asserting the
  SessionRepository contract against in-memory SQLite.
- __tests__/data/migrations.test.ts: every migration applies to an empty DB.
- __tests__/data/kill-recovery.test.ts: start session, log 2 sets, drop the
  connection, reopen, assert both sets survive.
- __tests__/data/seed.test.ts: seeding twice yields 60 exercises, not 120.

Rules:
- Weights are kilograms everywhere. No display conversion in this layer.
- Do not import React, expo-router or anything from src/ui.
- Keep files inside your surface; a change outside it is a defect, not a shortcut.
- Run `npm run verify` before handing back and paste the exact output.

When done, report: which S# are covered, the exact `npm run verify` output,
the files you touched, and anything you deliberately left out.
```

---

## What `opencode` will check when you hand it back

1. `git -C /home/samrdx/orca/workspaces/goat/pi status --short` — no file outside the surface.
2. `npm run verify` in that worktree, re-run by `opencode`, not trusted from the report.
3. The repository-contract suite must import the real implementation, not a mock.
4. `grep -r "expo-sqlite" src/ui` must return nothing.
5. Migrations must be additive: `git diff main -- drizzle/` shows only new files.

If any check fails, the branch goes back to T1 with the failing evidence; `opencode`
does not patch it.
