# Handoff — Phase 3, T2 (detail, warmup, custom exercise)

**Who runs this:** Antigravity, inside the `agy` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/agy`
**Branch:** `samrdx/agy`
**Spec:** `odd/tasks/phase-3-loop.md`, S4–S6, and the title link in S7.

Paste this into Antigravity:

```text
You are the UI owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/agy on branch samrdx/agy.

Read before writing anything:
- odd/tasks/phase-3-loop.md (your scope is S4, S5, S6, and the title link in S7)
- AGENTS.md section 2 and section 6
- docs/ux-flow-rules.md
- design/tokens/tokens.ts
- design/brand/brand.md
- src/ui/theme.ts
- src/ui/components/ValueSheet.tsx
- src/ui/components/SetRow.tsx
- src/features/exercises/exercise-picker-screen.tsx
- src/features/workout/workout-screen.tsx
- src/domain/types.ts
- src/data/repositories/exercise.repository.ts
- src/data/repositories/session.repository.ts
- src/data/repositories/pr.repository.ts

Allowed edit surface:
design/**
src/ui/**
src/features/**
__tests__/ui/**
__tests__/features/**

Never edit src/domain/**, src/data/**, drizzle/**, app/**, package.json,
or tsconfig.json. Never import expo-sqlite or drizzle-orm. Never hardcode
a hex, a radius, or a pixel gap. Import tokens from design/tokens/tokens.ts
or the existing theme module. Accent is for primary buttons, active icons,
focus, and PR moments only. Never use it as body text or a large fill.
Every control is at least 56px. Accessibility labels are Spanish.
testID is kebab-case: {screen-or-component}-{element}.

Do not add an image, a photo picker, or an illustration slot. The coordinator
rejected reference images for this slice. Do not edit app/exercise/[id].tsx.
That route swap is Opencode's job. Export the screen; do not mount it in app/.

Deliver three things.

1. Warmup on the set being logged (S4).
   Add optional props to ValueSheet: showWarmup?: boolean, warmup?: boolean,
   onWarmupChange?: (next: boolean) => void. When showWarmup is omitted,
   the sheet looks and behaves as it does today.
   When showWarmup is true, render a "Serie de calentamiento" switch inside
   the sheet, hit target >= 56, token colors, not an accent fill.
   In workout-screen, pass isWarmup through logSet when the lifter confirms
   the active row. The draft type needs an isWarmup flag. Completed rows
   stay non-editable in this slice: updateSet does not exist on your branch.
   Do not invent that method.

2. Create a custom exercise from an empty search (S5).
   In ExercisePickerScreen, when the filtered list is empty, keep the empty
   copy and add a button labeled "Crear ejercicio", testID
   exercise-picker-create.
   It opens a sheet. The lifter types a name (typing is allowed here; it is
   not a set value) and picks primaryMuscle and equipment from the unions in
   src/domain/types.ts. No free-text muscle or equipment.
   Submit calls repositories.exercise.createCustom, then adds that exercise
   to the active session the same way a catalogue pick does, then router.back().
   Disable submit while the name is blank. Labels in Spanish.
   testIDs: exercise-create-name, exercise-create-save.

3. Exercise detail component (S6) and the link (S7).
   Create src/features/exercises/exercise-detail-screen.tsx exporting
   ExerciseDetailScreen. Read the id with useLocalSearchParams<{ id: string }>().
   Load exercise.getById, pr.listByExercise, and
   session.getLastSetsForExercise(id, 20). Do not add a repository method.
   Show the exercise name, muscle, equipment, each personal record, and the
   recent sets as weight, reps, and completedAt. Numbers use
   fontVariant: ['tabular-nums'] and color ink, not accent.
   Empty, missing id, and unknown id each get a visible Spanish message and
   a way back is the stack header, which you must not hide.
   In workout-screen, the exercise title becomes a button that pushes
   /exercise/${exercise.exerciseId}. accessibilityLabel "Ver {name}".
   testID workout-open-exercise-${sessionExerciseId}.
   Do not remove the existing "Ant:" line.

Tests with React Native Testing Library. Prefer getByRole / getByLabelText.
- ValueSheet without the new props has no warmup switch.
- ValueSheet with showWarmup calls onWarmupChange.
- Picker empty state exposes "Crear ejercicio".
- ExerciseDetailScreen renders the name and a record from a fake repository.
  Do not open SQLite.

When you finish, report which S# you covered and the test command result.
```
