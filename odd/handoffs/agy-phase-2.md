# Handoff — Phase 2, T2 (UI Primitives)

**Who runs this:** you, in the Antigravity IDE, inside the `agy` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/agy`
**Branch:** `samrdx/agy`
**Spec:** `odd/tasks/phase-2-core.md` — read T2 and S7–S10.

> Why manual: Orca lists `antigravity` as a worker agent id, but the installed
> binary is the Electron IDE (v2.0.6) with no terminal agent mode. The supervised
> launch reached `agent_readiness` and timed out, falling back to a plain shell.
> That dispatch was released; nothing is left running.

---

Paste this into Antigravity:

```text
You are the UI-primitives owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/agy on branch samrdx/agy.

Read before writing anything:
- odd/tasks/phase-2-core.md (your scope is T2 and S7-S10)
- AGENTS.md (section 2 for your edit surface, section 6 for the testing contract)
- design/components/components.md
- design/tokens/tokens.ts
- design/brand/brand.md
- src/ui/theme.ts
- src/ui/contrast.ts
- src/domain/types.ts

Allowed edit surface (nothing outside this):
design/**
src/ui/**
src/features/**
__tests__/ui/**

Never edit: src/domain/**, src/data/**, drizzle/**, app/**, package.json,
tsconfig.json, biome.json. Never import expo-sqlite or drizzle-orm.

Deliver S7-S10: Button, Card, Stepper, SetRow, RestTimer, PRBadge exactly as
specified in design/components/components.md. Import every color, size, radius,
margin and font from src/ui/theme.ts. No literal hex, no raw pixel spacing.

Rules that are not negotiable:
- Minimum hit target is size.touchMin (56). SetRow height is size.setRow (64).
- Numeric text uses fontVariant: ['tabular-nums'] and color.ink. The neon accent
  is never body text, never a data value, never a large-area fill.
- Every interactive element carries accessibilityRole, a Spanish
  accessibilityLabel, and a testID of the form {component}-{element}
  (set-row-weight-{n}, set-row-check-{n}, rest-timer-skip, pr-badge-value).
- Stepper uses -2.5/+2.5 for kg and -1/+1 for reps, no keyboard required.

Tests are mandatory and RED before GREEN. Add __tests__/ui/ with one focused RNTL
test per primitive covering: render, the primary interaction
(press / step up / step down / check set / skip timer), accessible name via
getByRole or getByLabelText, tabular-nums on numeric text, and that no
interactive control is smaller than 56px.

Finish with: npm run format, npm run typecheck, npm run lint, npm test.
Paste the exact output.

Report which S# are covered, the exact verify output, the files you touched, and
anything you deliberately deferred.
```

---

## What `opencode` checks when you hand it back

1. `git -C /home/samrdx/orca/workspaces/goat/agy status --short` — nothing outside the surface.
2. `npm run verify` re-run by `opencode`, never trusted from the report.
3. `grep -rn "expo-sqlite\|drizzle-orm" src/ui src/features` returns nothing.
4. `grep -rnE "#[0-9a-fA-F]{6}" src/ui` returns nothing.
5. Every one of the six primitives exists and has a test referencing it by role or label.
