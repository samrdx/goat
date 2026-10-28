# Handoff — Phase 3, T1 (repeat and correct)

**Who runs this:** Pi, inside the `pi` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/pi`
**Branch:** `samrdx/pi`
**Spec:** `odd/tasks/phase-3-loop.md`, S1–S3.

Paste this into Pi:

```text
You are the data-core owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/pi on branch samrdx/pi.

Read before writing anything:
- odd/tasks/phase-3-loop.md (your scope is S1-S3)
- AGENTS.md section 2 and section 6
- src/data/repositories/session.repository.ts
- src/data/repositories/session.repository.impl.ts
- src/domain/types.ts
- __tests__/data/ for the existing repository test style

Allowed edit surface:
src/domain/**
src/data/**
drizzle/**
__tests__/domain/**
__tests__/data/**

Interface exception, and only this: you may add the two method signatures
below to src/data/repositories/session.repository.ts. Do not edit any other
repository interface. Do not edit src/ui/**, src/features/**, design/**,
app/**, package.json, or tsconfig.json. Do not import React.

Deliver S1 and S2.

S1. Add and implement:
repeatSession(sourceSessionId: string): Promise<WorkoutSession>

Behavior:
- If getActiveSession() would return a session, throw. Do not touch it.
- If the source id does not exist, throw.
- If the source finishedAt is null, throw. An open session is not a template.
- In one transaction, start a new session and clone that source's
  session_exercises in position order. Copy exerciseId, position, and notes.
- Copy no sets. The workout screen already prefills the next draft from
  getLastSetsForExercise. Cloning completed sets would fake a workout the
  lifter did not do.
- Return the hydrated new active session.

S2. Add and implement:
updateSet(setId: string, patch: { weightKg?: number; reps?: number; isWarmup?: boolean }): Promise<WorkoutSet>

Behavior:
- Update only the fields present in the patch.
- Keep setNumber and completedAt unchanged.
- The set must belong to the active session. If the set is missing, or its
  session is already finished, throw. Do not rewrite personal records here.
  Those recompute on completeSession.
- weightKg stays kilograms. No display conversion.

S3. Those two signatures are the only interface change.

Tests, RED before GREEN, in-memory SQLite, same style as the existing data tests:
- repeatSession clones exercises in order, copies zero sets, and the new
  session is the active one.
- repeatSession throws when an active session already exists, and the
  existing rows are unchanged.
- repeatSession throws for a missing id and for a session with finishedAt null.
- updateSet changes weight, reps, and isWarmup, and leaves setNumber and
  completedAt as they were.
- updateSet throws for a set on a finished session, and that row is unchanged.

Do not add an image column, a photo URI, or a backup version bump.
Do not implement named routines.
When you finish, report which S# you covered and the test command result.
```
