# Handoff — Figma fitness reference analysis

**Who runs this:** Antigravity, inside the `agy` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/agy`
**Branch:** `samrdx/agy`
**Base:** `5cb8053` (`main`). Fast-forward before editing. Do not branch off an older SHA.
**Spec:** this handoff. Read `odd/tasks/backlog.md` and `odd/tasks/phase-4-correct-set.md` first.

Paste this into Antigravity:

```text
You are the UI and design owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/agy on branch samrdx/agy.
Confirm the branch is at 5cb8053 or a fast-forward of it before you edit.
If it is behind, stop and say so. Do not rebase published history.

Read before writing anything:
- AGENTS.md section 2 and section 6
- docs/ux-flow-rules.md
- design/tokens/tokens.ts
- design/brand/brand.md
- odd/tasks/backlog.md
- odd/tasks/phase-4-correct-set.md
- odd/research/competitive-analysis.md (sections 3 and 7)
- odd/research/design-tooling.md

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

Do not add an image, a photo picker, or an illustration slot. Do not edit
app/**. The coordinator owns route wiring.

Task: analyze a Figma fitness-app design and turn what is useful into
actionable UX/UI work for Goat.

The user will share a Figma link or paste screenshots. Before they do,
ask for the link or the image. Do not invent a design from memory.

When the design is available, analyze it in this order and write the
result to odd/research/figma-fitness-reference.md:

1. What the design shows, in plain words. Screens, flows, components,
   typography, spacing, color, motion cues if visible. No judgment yet.

2. What Goat already has that matches. Map each observed element to an
   existing Goat screen, primitive, token, or flow. Quote file paths.

3. What Goat is missing that the design does better. For each gap, say
   whether it is a UX gap (faster, clearer, fewer taps), a visual gap
   (hierarchy, density, rhythm), or a motion gap (feedback, transition).

4. What the design does worse or that conflicts with Goat's rules.
   Examples: keyboard editing inside a row (rejected), celebration
   modals (rejected), kg/lb switching (rejected), screens below 56px
   targets, accent used as body text. Call these out explicitly so they
   are not copied.

5. A prioritized task list. Each item uses this shape:
   - Title
   - Why it matters (one sentence, tied to a real lifter scenario)
   - Scope (UI only, or needs pi for a repository method)
   - Surfaces touched
   - Risk line: item N (reason) or none, per AGENTS.md section 3
   - Suggested owner: antigravity, pi, or opencode
   - Estimated size: small / medium / large
   Keep the list to eight items or fewer. Order by impact on the core
   loop (log a set in two taps), not by visual polish.

6. A short "do not copy" list. Three items max. Things that look good
   but violate Goat's constraints or scope.

Rules for the analysis:
- Goat is dark-only, 56px minimum hit targets, two taps to log a set,
  no typing to correct a value, no dead ends, no accent as body text.
- Weights live in kg in the database. The UI converts only when
  formatting.
- Do not propose a new native module, a new dependency, or a schema
  migration without saying so explicitly and asking first.
- Do not propose reference images, bundled illustrations, or user photos.
  That stays deferred.
- Do not propose named routines, accounts, cloud, social, or ads.
- Prefer reusing existing primitives (Button, Card, Stepper, SetRow,
  RestTimer, PRBadge, ValueSheet) over new ones. A new primitive needs
  a reason that a reviewer would accept.
- Numeric data uses ink with fontVariant: ['tabular-nums']. Never accent.

Output: write odd/research/figma-fitness-reference.md, commit on
samrdx/agy with a conventional commit, and report which sections you
covered. Do not push unless asked. Do not edit app/**.
```
