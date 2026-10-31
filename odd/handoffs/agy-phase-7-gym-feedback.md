# Handoff — antigravity: gym feedback (haptics + keep-awake)

**Who runs this:** `antigravity`, inside its own worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/agy`
**Branch:** `samrdx/agy`
**Base:** `feat/phase-7-contracts`. This worktree also carries the unmerged photos commit; merge, never rebase.

```bash
cd /home/samrdx/orca/workspaces/goat/agy
git fetch --all
git merge feat/phase-7-contracts
git log --oneline -3   # the contract commit must be an ancestor of HEAD
```

A merge, not a fast-forward: this worktree has its own commit that must survive. If the merge conflicts, stop and report the conflicting files instead of resolving blindly.

## Paste into antigravity

```text
You are the UI and feature owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/agy on branch samrdx/agy.
Confirm feat/phase-7-contracts is an ancestor of HEAD before you edit. If it is
not, stop and say so. Do not rebase published history.

Read before writing anything, in this order, and read the task document only
until its `## Log` heading:
- odd/tasks/phase-7-gym-feedback.md   (the spec; S1-S7)
- AGENTS.md sections 2, 6 and 7
- docs/ux-flow-rules.md
- docs/design-review.md
- src/features/workout/workout-screen.tsx
- src/features/workout/rest-notifications.ts   (the isolation pattern to copy)
- src/ui/components/PRBadge.tsx   (its existing success haptic)
- __tests__/features/workout-screen.test.tsx

Allowed edit surface:
src/features/workout/**
src/ui/**
__tests__/features/**
__tests__/ui/**

Never edit src/data/**, src/domain/**, app/**, design/tokens/tokens.ts,
package.json or tsconfig.json. Never import expo-sqlite or drizzle-orm. Never
hardcode a hex, a radius or a pixel gap: import tokens from @/ui/theme.
Every control stays at least 56px. Accessibility labels are Spanish. testID is
kebab-case: {screen-or-component}-{element}. Numeric text uses
fontVariant: ['tabular-nums'] and never the accent colour.

Task: implement S1-S7 of odd/tasks/phase-7-gym-feedback.md.

Non-negotiables:
- expo-haptics and expo-keep-awake are already dependencies. Add nothing to
  package.json.
- Exactly one module imports expo-haptics: src/features/workout/gym-feedback.ts.
  Copy the isolation pattern from rest-notifications.ts.
- Every haptic call swallows its rejection. A phone without a haptic motor must
  never break a set.
- keep-awake is scoped to the active workout screen only, not to Hoy and not to
  the picker.
- One haptic per confirmed set, fired after logSet resolves. Never on mount.
  Never twice for the same rest period.
- PRBadge keeps its own haptic. Do not double it.
- Write the tests first, watch them fail for the right reason, then implement.
  Mock gym-feedback, expo-keep-awake and rest-notifications; never let a real
  native module load under Jest.

Verification you must run in the foreground and report verbatim:
- npx jest __tests__/features/workout-screen.test.tsx
- npm run verify

npm run verify includes the UI gate (npm run lint:ui). A raw number in a style
declaration or a hex literal fails it, and that is not a reason to weaken the
gate.

Commit on samrdx/agy in reviewable slices, conventional commits, no AI
attribution and no "Co-Authored-By". One commit for the feedback module with its
tests, one for keep-awake with its test. Do not push.

Report back:
- which S# you covered and which you did not, and why
- the exact output of both verification commands
- the commit hashes and their subject lines
- anything you had to decide that the spec did not cover
- if you made important discoveries or fixed a bug, save them to engram with
  mem_save, project: 'goat'

Close your final response with a `## Key Learnings` block of 1-5 numbered
factual items, or omit it if there is genuinely nothing reusable.
```

## What the coordinator checks when this lands

1. `git log --oneline feat/phase-7-contracts..samrdx/agy` — this slice plus the older photos commit, nothing unrelated.
2. `npm run verify` on the worktree.
3. `grep -rn "expo-haptics" src/` returns exactly one import, in `gym-feedback.ts`.
4. `grep -rn "keep-awake" src/` returns exactly one import, in `workout-screen.tsx`.
5. The workout-screen test asserts one haptic per set and none on mount — read the assertions, not the summary.
6. No file outside the allowed surface in the diff.
