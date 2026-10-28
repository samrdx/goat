# Handoff — Phase 4, T1 (correct a stored set)

**Who runs this:** Antigravity, inside the `agy` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/agy`
**Branch:** `samrdx/agy`
**Base:** `e12abba` (`main`). Fast-forward before editing. Do not branch off an older SHA.
**Spec:** `odd/tasks/phase-4-correct-set.md`, S1–S5.

Paste this into Antigravity:

```text
You are the UI owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/agy on branch samrdx/agy.
Confirm the branch is at e12abba or a fast-forward of it before you edit.
If it is behind, stop and say so. Do not rebase published history.

Read before writing anything:
- odd/tasks/phase-4-correct-set.md (your scope is S1-S5)
- AGENTS.md section 2 and section 6
- docs/ux-flow-rules.md
- src/ui/components/SetRow.tsx
- src/ui/components/ValueSheet.tsx
- src/features/workout/workout-screen.tsx
- src/features/exercises/exercise-picker-screen.tsx
- src/data/repositories/session.repository.ts

Allowed edit surface:
design/**
src/ui/**
src/features/**
__tests__/ui/**
__tests__/features/**

Never edit src/domain/**, src/data/**, drizzle/**, app/**, package.json,
or tsconfig.json. Never import expo-sqlite or drizzle-orm. Never hardcode
a hex, a radius, or a pixel gap. updateSet already exists. Do not add a
repository method. Do not add an image, a photo picker, or an illustration.

Deliver S1-S5.

S1. Completed rows in workout-screen must pass onPressWeight and onPressReps.
    Those presses open the existing ValueSheet with the stored weight or reps,
    and the stored isWarmup, pre-loaded. Listo calls
    repositories.session.updateSet(setId, patch) where patch contains only the
    changed fields. After it resolves, reload the session so the row shows the
    saved numbers. Do not change setNumber or completedAt.

S2. The active draft row stays a draft. It still updates local state and sends
    isWarmup through logSet on confirm. It must not call updateSet.

S3. If updateSet rejects, leave the row on the previous values and close the
    sheet. Do not deleteSet and logSet as a substitute.

S4. In exercise-picker-screen, remove the startSession fallback. If
    getActiveSession() returns null, pick and create return without writing.

S5. Do not render "Crear ejercicio" until listAll has settled. After a settled
    empty filter, the button stays.

Tests, React Native Testing Library, prefer getByRole / getByLabelText:
- Pressing a completed set's weight calls updateSet with that set id and the
  new weightKg, and does not call logSet.
- The draft row confirm still calls logSet and does not call updateSet.
- A rejected updateSet does not call deleteSet.
- The picker does not call startSession when getActiveSession returns null.
- "Crear ejercicio" is absent while the catalogue request is pending, and
  present when the settled filter is empty.

When you finish, commit on samrdx/agy and report which S# you covered and
the test command result. Do not push unless asked.
```
