# Phase 5 — Configurable rest duration

**Objective:** the 90-second rest timer stops being a hardcoded constant. The lifter sets their default once in Ajustes, it persists in the existing `settings` table, and the active workout reads it.

**Base:** `main` at `2d6bfe1` (PR #3 merged). No schema migration. No new dependency. No route change.

**Out of this slice:** reference images, bundled illustrations, user photos, named routines, kg/lb switching.

**Origin:** `odd/research/figma-fitness-reference.md` §5 item 3 — the only gap from that list still open. Evidence: `workout-screen.tsx` hardcodes `DEFAULT_REST_SECONDS = 90`, and `app/(tabs)/settings.tsx` renders a read-only `SettingRow` labelled `Descanso / 90 s`.

## Specs

S1. `src/domain/rest.ts` owns the contract as pure functions with no React and no SQL: `DEFAULT_REST_SECONDS = 90`, `MIN_REST_SECONDS = 15`, `MAX_REST_SECONDS = 300`, `REST_STEP_SECONDS = 15`.

S2. `normalizeRestSeconds(value)` snaps to the 15-second grid and clamps into 15–300. A non-finite input returns 90. Values already on the grid pass through unchanged.

S3. `parseStoredRestSeconds(raw)` returns 90 for `null`, `undefined`, empty, and non-numeric input. A numeric string goes through `normalizeRestSeconds`, so a stored `1000` reads as 300 and a stored `87` reads as 90.

S4. `SettingsRepository` exposes `getDefaultRestSeconds(): Promise<number>` and `setDefaultRestSeconds(seconds: number): Promise<void>`. It is added to `Repositories` as `settings`. The row lives in the existing `settings (key, value)` table under the key `default_rest_seconds`; writes upsert on that primary key.

S5. `getDefaultRestSeconds()` returns 90 when the row is absent. It never throws for a malformed row.

S6. Ajustes renders a `RestDurationRow` in place of the static `Descanso / 90 s` text: the stored value, a stepper with `Reducir descanso` / `Aumentar descanso` at 56dp minimum, and the value in `tabular-nums`. Changing it persists immediately through `setDefaultRestSeconds`. A failed write keeps the previous value on screen and shows an alert titled `No se pudo guardar el descanso`.

S7. `WorkoutScreen` reads the stored value once per session and uses it for the rest deadline and the notification instead of the constant. If the read fails, the workout keeps working with 90.

S8. Every touched control keeps `accessibilityRole`, a Spanish `accessibilityLabel`, and a kebab-case `testID`.

## Tasks

- T1 — Domain contract `src/domain/rest.ts` + `__tests__/domain/rest.test.ts`. Route: inline. Status: done.
- T2 — `SettingsRepository` interface + impl + provider wiring + `__tests__/data/settings.repository.test.ts`. Route: inline. Status: done.
- T3 — `RestDurationRow` + `__tests__/features/rest-duration-row.test.tsx`. Route: inline. Status: done.
- T4 — `app/(tabs)/settings.tsx` wiring and `WorkoutScreen` consumption + workout-screen test case. Route: inline. Status: done.
- T5 — `npm run verify` on the slice. Route: inline. Status: done.

## Verification

- RED observed before implementation: 4 new suites failed on missing modules; the `WorkoutScreen` case expecting `02:00` failed against the hardcoded 90 s.
- GREEN: `npx jest` — 24 suites, 109 passed.
- `npx biome check .` — 121 files, clean.
- `npm run typecheck` — clean.
- `routines-hub.test.tsx` needed a `settings` stub in its mock repositories: the shared `Repositories` contract grew. That suite still asserts the same behavior.
- Differential: `Stepper` is shared with `ValueSheet` for `kg`/`reps`. The existing `Stepper`, `ValueSheet`, `SetRow` and workout suites pass unchanged, so the added `s` unit did not alter those paths.

## Log

L1 — User request, verbatim: "esta muy desviado lo que trabajo agy? yo le solicite los cambios que existen actualmente pero no se si choca con lo que ya tenemos estructurado, de todas maneras vamos resolviendo el lint + el descanso configurable"

L2 — Lint fix landed before this slice: unused `View` import removed from `app/(tabs)/index.tsx`, `noConfusingVoidType` and formatting fixed in `__tests__/app/today-screen.test.tsx`. `npx biome check .` clean, `npm run typecheck` clean, 20 suites / 90 tests green.

L3 — Route decision: this slice is serial (the UI cannot compile before the repository type exists), so it runs inline on `main` rather than through `pi`/`agy` worktrees. `pi` must fast-forward before its next data task.

L4 — Scope audit of the merged PR #3, answering L1. It does not break the architecture: `src/features/**` still never imports `expo-sqlite` or `drizzle-orm`, `routines-hub.tsx` and `explore-programs-modal.tsx` import tokens from `@/ui/theme`, and no hex literal appears in `src/features/routines/**`. It does break three other things: (a) scope — `PLAN.md` §6 lists routines and mesocycles as deliberately out, and the research §6 lists named routines as do-not-copy; (b) a closed spec — `applyRoutineToActiveSession` calls `startSession()` when there is no active session, which is exactly what phase 4 S4 forbade for the picker; (c) matching quality — it falls back to `includes` matching and, when nothing matches, silently adds the first catalogue exercise.

L5 — Owner decision (2026-10-30): exercise photos are in scope, requested by the user. Correction to L4 and to `odd/research/figma-fitness-reference.md` §4.7 and §6: **no rule ever forbade exercise photos.** `AGENTS.md` does not mention them; `PLAN.md` §6 excludes "fotos de progreso" (body progress photos), a different feature. The research doc had misquoted `AGENTS.md` §1, and that misquote propagated into this task log. The blocker for `b313770` is technical, not scope: it points images at `https://raw.githubusercontent.com/...` with no `onError` fallback, and `PLAN.md` §2 and §7 require the app to work with no signal. It also registers `.agents/skills/goat-pr/SKILL.md` in `AGENTS.md` while `.agents/skills/*` is gitignored, so that reference resolves only on the `agy` disk.

L6 — Routines Hub value check for the owner question: 5 programs, 19 routines, 40 distinct exercise names, and **40/40 match the seeded catalogue exactly**, so `applyRoutineToActiveSession`'s `includes()` fallback and its "add the first catalogue exercise" branch never fire for the shipped data. What the hub buys is one tap that fills an empty session with the right 4–5 ordered exercises. What it does not do: remember the program position, rotate days, or track progression.

