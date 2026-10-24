# Phase 1 — Expo Scaffold, Frozen Contracts & Router Shell

**Objective:** scaffold the runnable Expo + TypeScript (`strict`) + Biome + Expo Router + Jest baseline, freeze the domain types and repository interfaces (`src/domain/types.ts`, `src/data/repositories/*.ts`) so `pi` and `antigravity` can work in parallel without file collisions, and verify token/accessibility invariants with deterministic tests.

**Problem & Why:** Phase 0 established the brand, design tokens (`design/tokens/tokens.ts`), component specs (`design/components/components.md`), folder tree, and multi-worktree agentic rules (`AGENTS.md`). Phase 1 turns that skeleton into a runnable, typechecked, linted, and tested Expo project and freezes the TypeScript contracts shared across all 3 Orca worktrees (`main`, `samrdx/pi`, `samrdx/agy`).

**Scope:**
- `package.json`, `tsconfig.json`, `biome.json`, `app.json`, `jest.config.js`
- `src/domain/types.ts` and `src/data/repositories/{exercise,session,pr}.repository.ts` (interfaces only; SQLite implementation belongs to Phase 2 in `pi`)
- `__tests__/design/tokens.test.ts` (WCAG contrast and Goat design token invariant tests)
- `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/{index,history,settings}.tsx`, `app/workout/[id].tsx`, `app/exercise/[id].tsx` consuming `src/ui/theme.ts`

**Delivery Strategy:** `ask-on-risk` (forecast: ~350 authored lines across 2 work-unit commits on `feat/phase-1-scaffold`).

## Tasks

- [x] T1 — Configure Expo + TypeScript (`strict`) + Biome + Jest toolchain (`package.json`, `tsconfig.json`, `biome.json`, `app.json`, `jest.config.js`) and freeze domain/repository contracts (`src/domain/types.ts`, `src/data/repositories/exercise.repository.ts`, `src/data/repositories/session.repository.ts`, `src/data/repositories/pr.repository.ts`) + token invariant tests (`__tests__/design/tokens.test.ts`) with observed RED → GREEN. (Route: direct inline — `subagent` permission denied twice)
- [x] T2 — Implement the Expo Router dark-theme shell (`app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/history.tsx`, `app/(tabs)/settings.tsx`, `app/workout/[id].tsx`, `app/exercise/[id].tsx`) strictly using `src/ui/theme.ts` tokens (`>=56px` touch targets, `tabular-nums`, zero hardcoded hexes) and verify `npm run typecheck`, `npm run lint`, and `npm test`. (Route: direct inline)
- [x] T3 — Commit work units on `feat/phase-1-scaffold` (`f8fc357`, `7b0c65a`, `cdc3c44`, `96ce258`), assessed `medium` / `under_budget` (no native review due), merged to `main`, and fast-forwarded `samrdx/pi` and `samrdx/agy`, run `gentle-ai review assess`, merge to `main`, and fast-forward `samrdx/pi` and `samrdx/agy` worktrees. (Route: direct inline git state)

## Evidence

- RED: `Cannot find module '@/ui/contrast'` (1 suite failed, 0 tests).
- GREEN: `npm test` → 5 passed, 1 suite.
- `npm run typecheck` → exits 0 (`tsc --noEmit`).
- `npm run lint` → `Checked 37 files`, no fixes.
- `npx expo export --platform android` → bundle produced (`_expo/static/js/android/entry-*.hbc`, 2.5 MB) and only 5 font files (1.2 MB) after switching to per-weight imports.
- Expo SDK 58 ships React 19.3.0 + React Native 0.88.0 + TypeScript 6.0.3.

## Notes

- `jest-expo` + `@testing-library/react-native` are installed but Phase 1 tests are pure-TS; RNTL component tests arrive with the primitives in Phase 2.
- `package-lock.json` is gitignored on purpose (npm install with `--no-package-lock`).

## Acceptance Criteria & Checks

- `npm run typecheck` (`tsc --noEmit`) exits 0 with `strict: true`.
- `npm run lint` (`biome check`) exits 0 with zero errors.
- `npm test` (`jest`) exits 0 and verifies WCAG contrast ratios (`ink` and `inkSecondary` on `bg`, `surface`, `surfaceRaised`, and `bg` on `accent`), touch target minimums (`>=56px`), set row height (`>=64px`), and 4pt spacing scale.
- Zero literal hex colors or raw pixel spacing in `app/**`.
- All 3 worktrees (`main`, `samrdx/pi`, `samrdx/agy`) are synced to the completed Phase 1 commit.
