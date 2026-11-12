# Backlog — verified against the code

Source: `odd/research/competitive-analysis.md`, corrected by its §7 verification appendix. Re-reconciled against `main` @ `10e595f` on 2026-11-11: every claim below now carries a `path:line` evidence line, and the ones the code made false were corrected (most notably P1-1, which had been written off as "not implemented").

## Where the app stands

State at `10e595f`, each claim backed by code:

| Layer | State at `10e595f` | Evidence |
|---|---|---|
| Design system | 6 primitives, `/gallery`, `ValueSheet` for the draft row, correction and the warmup switch | `app/gallery.tsx`; warmup switch in `src/ui/components/ValueSheet.tsx:64-79` |
| Data | `repeatSession` and `updateSet` exist, are tested, and **both are called from the UI** | `src/data/repositories/session.repository.ts:60,62`; UI calls at `src/features/today/today-screen.tsx:101` and `src/features/workout/workout-screen.tsx:303`; tests at `__tests__/data/data-core.test.ts:154,241` |
| Workout loop | Hoy (with open sessions under "En curso"), picker, active session, rest timer on a wall-clock deadline, dev-build local notification, repeat last | `src/features/today/today-screen.tsx:153-172`; deadline at `src/features/workout/workout-screen.tsx:64,232-234`; notification scheduling at `src/features/workout/rest-notifications.ts:104,128`; repeat at `src/features/today/today-screen.tsx:101` |
| Exercise detail | `app/exercise/[id].tsx` renders `ExerciseDetailScreen` | `app/exercise/[id].tsx:5` |
| Custom exercise | Picker can create one. The top-bar "Crear" button is visible even before the catalogue loads, and creation starts/joins a session if none is active. | Top-bar button without a `loaded` guard: `src/features/exercises/exercise-picker-screen.tsx:209-213`; `createCustom` call and session resolution: `src/features/exercises/exercise-picker-screen.tsx:165-177` |
| Not in the UI | Reference images. (Correction of a stored set **is** in the UI since phase 4.) | Stored-set correction: `src/features/workout/workout-screen.tsx:285-305` |

The next-slice pointer (`odd/tasks/phase-4-correct-set.md`) is historical: that slice merged as
PR #2. There is no active next slice; the P2 section below is the only open pool.

## P0 — the app does not exist without these

1. **DONE — Active workout screen** (`app/workout/[id].tsx`). Add an exercise from the catalogue, render `SetRow`s pre-filled from `getLastSetsForExercise`, confirm a set in one tap, correct it through `ValueSheet`, close the session.
   Evidence: every competitor's core loop is this screen; ours is a placeholder.
   Real building blocks: `sessionRepository` (7 methods, all tested), `SetRow`, `ValueSheet`, `Stepper`.
   The `repeatSession`-style clone was built later (see P1-1, now done). Code at `src/features/workout/workout-screen.tsx`, `getLastSetsForExercise` at `src/data/repositories/session.repository.ts:58`.

2. **DONE — Resume banner on Hoy.** If `getActiveSession()` returns a session, the primary CTA must say "Continuar entrenamiento" and route into it.
   Evidence: reported data loss in Strong and Fitbod when a session is abandoned by navigation.
   Status: shipped, then superseded by phase 9 (#11): instead of a single banner, Hoy lists open sessions under "En curso" with a "Ver todas (N)" affordance, so the correction is the multi-session UI, not the literal CTA text. `getActiveSession()` exists at `src/data/repositories/session.repository.ts:29`; the open-session UI at `src/features/today/today-screen.tsx:153-172` (the "Continuar entrenamiento" string no longer exists anywhere in `src/` or `app/`).

3. **DONE (dev build) — Rest timer with a background notification.** The countdown now starts on set completion and is derived from a wall-clock deadline (`restUntil`), so it stays correct after the app is backgrounded or the interval is throttled (`src/features/workout/workout-screen.tsx:64,232-234`). **The background notification is blocked in Expo Go**: `expo-notifications@58.1.6` throws `Cannot find native module 'ExpoTopicSubscriptionModule'` when evaluated in Expo Go, and the throw surfaces as a global uncaught error that a dynamic import cannot catch. `Constants.executionEnvironment` does not identify Expo Go here either. Now that the project builds its own APK (`npx expo run:android`, JDK 21 from Android Studio's JBR), `expo-notifications` is reinstated: the timer schedules one local notification on set confirm (`src/features/workout/rest-notifications.ts:104`), cancels and reschedules on `+15 s`, and cancels on skip or session close (`src/features/workout/rest-notifications.ts:128`). Jest cannot load it, so the notification side is isolated in `src/features/workout/rest-notifications.ts` and the file/share side in `src/features/settings/export-backup.ts`.

4. **DONE — Previous-session sub-label.** A muted `Ant: 80 kg × 8` line under the exercise header so the lifter sees the target without leaving the screen.
   Evidence: reviewers of the anchor app revolted when an update hid previous sets.
   Status: shipped; data flows from `getLastSetsForExercise` (`src/data/repositories/session.repository.ts:58`).

## P1 — closes real gaps, after the loop works

1. **DONE — Repeat last workout.** This item used to read "*Not implemented* — the report was wrong"; that note is now itself wrong: `repeatSession` shipped and is wired. It clones exercises and set structure in one transaction (`src/data/repositories/session.repository.impl.ts:408`), is exposed on the repository interface (`src/data/repositories/session.repository.ts:60`), is invoked from Hoy ("Repetir último", `src/features/today/today-screen.tsx:101`) and from session detail (`src/features/session-detail/session-detail-screen.tsx:98`), and has tests incl. unknown-id and open-session rejection (`__tests__/data/data-core.test.ts:154,189,203,216`).
2. **DONE — JSON export/import.** All six tables to a versioned file (`BACKUP_VERSION` at `src/data/backup.ts:21`), exported through the system share sheet, imported by replacing the database after a destructive confirm. Six tests cover the round trip, restore into an empty database, replacement versus merge, saved routines, compatibility with pre-routines version-1 files, and rejection of foreign or newer files (`__tests__/data/backup.test.ts:20,47,72,97,113,149`).
3. **DONE — Custom exercise creation**, surfaced when a catalogue search returns nothing. `createCustom` exists and is tested (`src/data/repositories/exercise.repository.ts:12`); the picker calls it from its empty state (`src/features/exercises/exercise-picker-screen.tsx:170`).
4. **DONE — Warmup toggle in `ValueSheet`.** Column `is_warmup` (`src/data/db.ts:47`) and PR filtering (`src/data/repositories/session.repository.impl.ts:395`) exist, and so does the control now: `showWarmup`/`onWarmupChange` in `src/ui/components/ValueSheet.tsx:13-15,64-79`, wired by `src/features/workout/workout-screen.tsx:506-517`, persisted via `updateSet` (`src/data/repositories/session.repository.impl.ts:493-494`), UI-tested at `__tests__/features/workout-screen.test.tsx:160`.

## Build facts worth remembering

- Native builds need `JAVA_HOME=/opt/android-studio/jbr` (JDK 21). The system JDK 27 breaks the Android Gradle toolchain.
- A full rebuild is about six minutes; adding a native module requires `npx expo prebuild --clean` first.
- `android/` and `ios/` are gitignored (CNG) and must also be excluded from Biome.
- The emulator's 5.8G data partition fills up; `adb install --streaming` plus removing unused apps is the workaround.

## P2 — later, only with evidence

- Microloading step toggle (`2.5 / 1 / 0.5 kg`) inside `ValueSheet`.
- Pinned per-exercise note.
- Named routine templates.

## Rejected permanently

Carried from the report §6, and worth restating because each one is a way this app could stop being this app: accounts and cloud, ads and upsells, social feeds, AI workout generation, animated exercise media, recovery heatmaps, `kg`/`lb` switching, keyboard editing inside `SetRow`, celebration modals, watch companions.

## Rule for adding anything here

An item enters P0/P1 only with evidence that a real lifter hit the problem (a review quote, a support thread, or your own logged session). Not because a competitor has it.
