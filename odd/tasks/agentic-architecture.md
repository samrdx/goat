# Agentic Architecture & Multi-Worktree Skill Setup

**Objective:** establish Goat's multi-agent worktree architecture across `opencode`, `pi`, and `antigravity`, install the curated + user-requested skill pack in `.agents/skills/`, document worktree boundaries in `AGENTS.md`, and synchronize all three Orca worktrees with `main`.

**Problem & Why:** Orca hosts three living agents in separate git worktrees (`/home/samrdx/orca/projects/goat`, `/home/samrdx/orca/workspaces/goat/pi`, `/home/samrdx/orca/workspaces/goat/agy`). Currently `pi` and `agy` sit at the empty initial commit (`904b036`), `goat-design` is only in `.opencode/skills/`, and none of the Expo/React Native/Drizzle/testing/design skills are installed in the shared `.agents/skills/` directory. Without explicit surface boundaries, parallel agents in Expo will collide on shared files.

**Scope:**
- Unify project skills under `.agents/skills/` (`--copy` so skills are self-contained in git across worktrees).
- Install the 9 curated stack skills + 3 user-requested skills (`design-mobile-apps`, `brainstorming`, `agent-browser`).
- Author `AGENTS.md` defining each living agent's worktree, allowed edit surface, contract-first workflow, and skill routing.
- Refresh `.atl/skill-registry.md` and persist to Engram.
- Merge `feat/design-foundation` into `main` and sync `samrdx/pi` and `samrdx/agy` worktrees.

**Delivery Strategy:** `ask-on-risk` (forecast: ~250 authored lines in `AGENTS.md` + `PLAN.md`, excluding installed third-party skill files).

## Tasks

- [x] T1 — Unify `.agents/skills/` (move `goat-design` from `.opencode/skills/` to `.agents/skills/`) and install the 12 skills (`vercel-react-native-skills`, `animate-expo`, `expo-dev-client`, `expo-ui`, `expo-native-ui`, `expo-router`, `expo-examples`, `drizzle-orm-patterns`, `react-native-testing`, `limrun-maestro-testing`, `design-mobile-apps`, `brainstorming`, `agent-browser`) into the project. (Route: delegated direct worker)
- [x] T2 — Author root `AGENTS.md` and update `PLAN.md` with the 3-worktree agentic architecture (`opencode`, `pi`, `antigravity`), strict allowed edit surfaces, contract-first sync rules, and skill routing table. (Route: delegated direct worker)
- [x] T3 — Refresh `.atl/skill-registry.md` via `gentle-ai skill-registry refresh --force`, configure `.gitignore` for `.atl/`, and persist `skill-registry` to Engram. (Route: delegated direct worker + parent Engram sync)
- [x] T4 — Commit work unit (`ab196a8`), untrack third-party `npx skills` vendor directories in `.gitignore` (keeping them on disk in `.agents/skills/` across all 3 worktrees while tracking `.agents/skills/goat-design/`), fast-forward `master` / `main`, and sync `/home/samrdx/orca/workspaces/goat/pi` (`samrdx/pi`) and `/home/samrdx/orca/workspaces/goat/agy` (`samrdx/agy`). Assessed tier: `medium`, outcome: `under_budget` (`review_due: false` from base `904b036`). (Route: direct inline git state)

## Acceptance Criteria & Checks

- All 14 project skills (`goat-design` + 13 installed skills) exist under `.agents/skills/` as real files (no broken symlinks across worktrees).
- `AGENTS.md` clearly defines the worktree paths, branches, allowed edit surfaces, and skill assignments for `opencode`, `pi`, and `antigravity`.
- `.atl/skill-registry.md` indexes all project and user skills and is mirrored in Engram.
- `git worktree list` shows `main`, `samrdx/pi`, and `samrdx/agy` at the same commit SHA with clean working trees.
