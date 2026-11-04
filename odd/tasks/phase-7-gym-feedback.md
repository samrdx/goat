# Phase 7 — Gym feedback: haptics and keep-awake

**Objective:** the phone does not lock while a session is active, and every confirmed set is felt without looking. Both are `PLAN.md` §7 requirements, and `expo-keep-awake` is already a dependency that nothing imports.

**Base:** `feat/phase-7-contracts`. No new dependency: `expo-haptics` and `expo-keep-awake` are already installed.

**Out of this slice:** the rest-timer notification, `PRBadge` styling, photos, routines persistence.

## Specs

S1. One module, `src/features/workout/gym-feedback.ts`, owns every workout haptic call: `confirmSetFeedback()` and `restFinishedFeedback()`. It is the only file under `src/features/**` that imports `expo-haptics`; `PRBadge` keeps its own pre-existing import for its own success haptic (S4), and a `src/ui` component never imports from `src/features/**`. Every call swallows its rejection so a device without a haptic motor never breaks a set.

S2. `WorkoutScreen` calls `confirmSetFeedback()` exactly once per confirmed set, after `logSet` resolves. A warmup set gets the same feedback: the lifter still needs to know the tap landed.

S3. `restFinishedFeedback()` runs once when the remaining rest time reaches zero from above. Never on mount, never twice for the same rest.

S4. `PRBadge` keeps its own success haptic. Do not add a second one for the same event.

S5. The screen stays awake while a session is active, through `useKeepAwake` from `expo-keep-awake`, scoped to `WorkoutScreen` and released on unmount. Not on Hoy, not on the picker.

S6. Tests, with `gym-feedback`, `expo-keep-awake` and `rest-notifications` mocked: one call per confirmed set, none on mount, none when `logSet` rejects, and keep-awake active with a session and inactive without one.

S7. The UI gate stays green: no hex literal, no raw numeric geometry, every `Pressable` still with role, Spanish label and kebab-case testID.

## Tasks

- T1 — Feedback module, screen wiring, keep-awake and tests. Route: delegated to `antigravity`.

## Log

L1 — Cause: `grep` for `keep-awake` over `src/` and `app/` on 2026-10-30 returns nothing, and the only `Haptics.` call in the codebase is in `PRBadge`. `PLAN.md` §7 requires `keep-awake` during an active session and haptic feedback; Fase 5 lists haptics as its first deliverable.

L2 — User decision: delegate this and the persisted-routines slice through handoffs and read the commits when they land.

L3 — Correction (2026-10-31, after delivery): S1 originally read "the only file that imports `expo-haptics`", which contradicts S4 (PRBadge keeps its success haptic) and the rule that `src/ui` never imports from `src/features`. Two files import it today: `src/ui/components/PRBadge.tsx` (pre-existing) and `gym-feedback.ts`. The shipped reading satisfies both specs; S1 was reworded instead of touching PRBadge.

L4 — Correction (2026-10-31, after delivery): a workout test was named "works for warmup sets" without asserting a warmup set. S2 requires warmup parity, so the assertion is owed, not the rename.
