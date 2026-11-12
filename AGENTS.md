# Goat — Agentic Architecture & Multi-Worktree Operating Guide

Goat is a local-first, offline personal gym tracker built for two-tap set logging, automatic rest timers, and personal record tracking. It coordinates three living agents in dedicated Orca git worktrees (`opencode`, `pi`, and `antigravity`) separated by Clean Architecture boundaries so parallel work never collides on shared files.

## 1. Project Overview & Stack

| Layer | Choice | Notes |
|---|---|---|
| Runtime & Language | Expo SDK 58 + TypeScript (`strict`) | Host runner uses Node 26 (`npm` / `npx`) on Linux (CachyOS) |
| Routing | Expo Router (`app/**`) | File-based, typed routes |
| Persistence | `expo-sqlite` + Drizzle ORM | Local-first offline storage; UI only consumes async repository interfaces |
| UI & Motion | Custom tokens (`design/tokens/tokens.ts`), `@expo/ui`, Reanimated, `expo-haptics`, `expo-keep-awake` | Dark-only theme (`#0A0B0D` canvas, `#C6FF00` neon lime accent), >=56px hit targets |
| Testing & Verification | Jest + React Native Testing Library + Maestro | Android (`adb` + emulator/device) is the primary build/test target; personal iPhone via Expo Go is the daily validation device |

## 2. Multi-Agent Worktree Topology (Orca Living Agents)

| Living Agent | Orca Worktree Path | Primary Branch / Slice | Allowed Edit Surface | Role & Subagent Scope |
|---|---|---|---|---|
| `opencode` | `/home/samrdx/orca/projects/goat` | `main` / integration branches | `PLAN.md`, `AGENTS.md`, `odd/**`, `app/**`, `package.json`, `src/data/repositories/*.ts` (interfaces), E2E flows | Coordinator & Integrator: owns ODD task tracking, freezes repository/theme contracts on `main`, wires Expo Router screens in `app/**`, merges `pi` and `agy` branches, runs Android (`adb`/emulator) & iPhone (Expo Go) verification |
| `pi` | `/home/samrdx/orca/workspaces/goat/pi` | `samrdx/pi` (`feat/data-*`) | `src/domain/**`, `src/data/**`, `drizzle/**`, `__tests__/domain/**`, `__tests__/data/**` | Local Backend & Domain Owner: pure TypeScript domain logic (`pr.ts`, `volume.ts`), Drizzle SQLite schema & migrations, repository implementations, and in-memory SQLite unit tests. Zero UI edits |
| `antigravity` | `/home/samrdx/orca/workspaces/goat/agy` | `samrdx/agy` (`feat/ui-*`) | `design/**`, `src/ui/**`, `src/features/**` (presentational components & hooks) | Design System & Mobile UI Owner: implements the 6 core primitives (`Button`, `Card`, `Stepper`, `SetRow`, `RestTimer`, `PRBadge`), Reanimated micro-interactions, and feature views against repository interfaces. Zero SQLite/schema edits |

### Why We Never Split by iOS vs Android

Expo shares ~98% of its codebase across platforms. Assigning one agent to iOS and another to Android would force both agents to edit `src/ui/**`, `src/features/**`, and `app/**` simultaneously, causing continuous merge conflicts. Splitting by Clean Architecture boundaries (`data/domain` vs `design/ui/features` vs `app/integration`) guarantees zero file overlap across worktrees while keeping UI completely decoupled from SQLite.

## 3. Contract-First Synchronization Protocol

1. **Freeze Contracts on `main`**: `opencode` defines or updates shared contracts (`design/tokens/tokens.ts`, `src/ui/theme.ts`, and `src/data/repositories/*.ts` interfaces) on `main` and fast-forwards `samrdx/pi` and `samrdx/agy` so all three worktrees start from the exact same commit SHA.
2. **Parallel Worktree Execution**: `pi` (domain + Drizzle SQLite + data tests) and `antigravity` (design system primitives + feature UI + component tests) execute concurrently within their strict Allowed Edit Surfaces.
3. **Integration & Device Verification**: `opencode` merges `samrdx/pi` and `samrdx/agy` into the integration branch / `main`, wires Expo Router routes in `app/**`, and runs Jest, Android (`adb`/emulator), and iPhone (Expo Go) verification.
4. **Commit Authorship Labels**: every commit is labelled with the agent that worked it — `OC` (opencode), `pi` (pi), `agy` (antigravity). The label follows the slice owner declared in that task's `Route:` line in `odd/tasks/*.md`, never the person who ran `git push`: an inline slice is `OC` even when it touches `src/data/**`. The commit-by-commit map lives in `odd/STATUS.md` and appears as a prefix on the hash in a PR's `## Commits` section. It is never added to commit messages or PR titles, because `goat-pr` forbids attribution there.

## 4. Project Skill Registry (`.agents/skills/`)

All project skills are installed as self-contained files in `.agents/skills/<skill-name>/SKILL.md` so every git worktree shares the exact same skill set without broken symlinks. Living agents and their spawned subagents must load the matching `SKILL.md` before executing tasks in that domain:

| Skill | Path | Primary Agents | Mandatory Trigger / When to Load |
|---|---|---|---|
| `goat-design` | `.agents/skills/goat-design/SKILL.md` | `antigravity`, `opencode` | Before writing or reviewing any Goat UI screen, primitive, style, token, or accessibility rule |
| `design-mobile-apps` | `.agents/skills/design-mobile-apps/SKILL.md` | `antigravity`, `opencode` | Designing mobile app screens, exploring layouts, or translating mobile design specs into React Native |
| `brainstorming` | `.agents/skills/brainstorming/SKILL.md` | `opencode`, `pi`, `antigravity` | Before creative ideation, new feature exploration, or component behavior design |
| `vercel-react-native-skills` | `.agents/skills/vercel-react-native-skills/SKILL.md` | `antigravity`, `opencode` | Building React Native components, optimizing `FlashList` performance, or applying mobile best practices |
| `animate-expo` | `.agents/skills/animate-expo/SKILL.md` | `antigravity` | Implementing Reanimated timers, spring/timing transitions, gesture handoffs, and `expo-haptics` feedback |
| `expo-ui` | `.agents/skills/expo-ui/SKILL.md` | `antigravity`, `opencode` | Using `@expo/ui` native primitives (`BottomSheet`, pickers, switches, sliders, grouped lists) |
| `expo-native-ui` | `.agents/skills/expo-native-ui/SKILL.md` | `antigravity`, `opencode` | Building native-feeling Expo screens, semantic colors, native controls, and responsive mobile layouts |
| `expo-router` | `.agents/skills/expo-router/SKILL.md` | `opencode`, `antigravity` | Wiring file-based routes, tabs, dynamic segments (`workout/[id]`, `exercise/[id]`), modals, and navigation headers in `app/**` |
| `expo-dev-client` | `.agents/skills/expo-dev-client/SKILL.md` | `opencode` | Building or configuring local Android development clients or troubleshooting native Expo runtime builds |
| `expo-examples` | `.agents/skills/expo-examples/SKILL.md` | `opencode`, `pi`, `antigravity` | Referencing canonical `expo/examples` patterns when integrating SQLite, Reanimated, Router, or third-party SDKs |
| `drizzle-orm-patterns` | `.agents/skills/drizzle-orm-patterns/SKILL.md` | `pi`, `opencode` | Defining `expo-sqlite` Drizzle schemas, indexes, relations, type-safe queries, transactions, and migrations |
| `react-native-testing` | `.agents/skills/react-native-testing/SKILL.md` | `antigravity`, `pi`, `opencode` | Writing or fixing Jest + React Native Testing Library (`@testing-library/react-native`) component and hook tests |
| `limrun-maestro-testing` | `.agents/skills/limrun-maestro-testing/SKILL.md` | `opencode` | Authoring, debugging, or executing Maestro YAML E2E flows |
| `agent-browser` | `.agents/skills/agent-browser/SKILL.md` | `opencode`, `antigravity` | Automating browser checks, inspecting web previews/docs, or extracting reference UI data |
| `find-skills` | `.agents/skills/find-skills/SKILL.md` | `opencode` | Discovering and installing additional skills into `.agents/skills/` via `npx skills` |
| `goat-pr` | `.agents/skills/goat-pr/SKILL.md` | `antigravity`, `pi`, `opencode` | Mandatory: Preparing, verifying, and publishing Pull Requests in Spanish after explicit human authorization |

## 5. Pre-Flight Checklist for Every Agent

- [ ] **Reply to the human in Spanish (Rioplatense), always — every agent, on every turn and every report.** Code, comments, tests, commit messages and PR titles stay in English; the conversation with the owner does not. This file being written in English is not an exception to that rule.
- [ ] Verify current worktree (`pwd` and `git branch --show-current`) matches your assigned agent identity (`opencode`, `pi`, or `antigravity`).
- [ ] Confirm every file you plan to touch falls inside your **Allowed Edit Surface** in Section 2.
- [ ] Read the matching `SKILL.md` files from `.agents/skills/` (and `.atl/skill-registry.md` when delegating to subagents) before writing code.
- [ ] Never create or publish a Pull Request without explicit human approval. When authorized, invoke `goat-pr` and ensure all titles, descriptions, and Orca metadata are strictly in Spanish.
- [ ] Never import `expo-sqlite` or Drizzle inside `src/ui/**`, `src/features/**`, or `app/**` — consume repository interfaces from `src/data/repositories/` only.

## 6. Testing Contract

The full strategy lives in `docs/testing-strategy.md`. Non-negotiables for every agent:

- Every interactive element ships `accessibilityRole` + `accessibilityLabel` (Spanish) + a kebab-case `testID` of the form `{screen-or-component}-{element}`.
- RNTL queries prefer `getByRole` / `getByLabelText`; `getByTestId` is the last resort.
- The agent that writes production code writes its tests in the same commit. `opencode` rejects a branch whose owner skipped tests instead of backfilling them.
- Numeric text always asserts `fontVariant: ['tabular-nums']`.
- `npm run verify` includes the deterministic UI gate (`npm run lint:ui`): no hex literals, no SQLite in the UI layer, no raw numeric geometry, and every `Pressable` with role, Spanish label and testID. Rule by rule in `docs/design-review.md`.
- A UI change is not done because `npm run verify` passes. Capture the touched screens at three widths (`npm run design:capture -- <screen>`), judge them against the twelve checks in `docs/design-review.md`, and fix the three worst failures before merging. A screen nobody looked at is a defect, not a default.

## 7. Navigation & Flow Contract

Full rules: `docs/ux-flow-rules.md`. Binding for every agent:

- **No dead ends.** Any route opened with `router.push` keeps its stack header with a back control, or renders its own visible close affordance. Hiding `headerShown` without one is a defect.
- **Back never destroys work.** The active session lives in SQLite from the first set; leaving a screen must not discard it.
- **Two taps to log, no typing to correct.** Confirming a set is one tap. Correcting a value opens the `ValueSheet`, which reuses `Stepper` with the current value pre-loaded.
- **Inline controls must earn their space.** A control may be added to `SetRow` only if it keeps every target at 56dp inside the 64dp row at 411dp width. Today the row is already full.
