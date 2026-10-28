# Backlog — verified against the code

Source: `odd/research/competitive-analysis.md`, corrected by its §7 verification appendix. The table below was rechecked after PR #1 merged as `e12abba` (2026-10-28). The P0 notes further down were written earlier; trust this table, then `odd/tasks/phase-4-correct-set.md`.

## Where the app stands

| Layer | State at `e12abba` |
|---|---|
| Design system | 6 primitives, `/gallery`, `ValueSheet` for the draft row and the warmup switch |
| Data | `repeatSession` and `updateSet` exist and are tested. `updateSet` is not called from the UI. |
| Workout loop | Hoy, picker, active session, resume banner, rest timer, dev-build notification, repeat last |
| Exercise detail | `app/exercise/[id].tsx` renders `ExerciseDetailScreen` |
| Custom exercise | Picker empty state can create one. It also shows that button before the catalogue loads, and it starts a session if none is active. |
| Not in the UI | Correction of a stored set. Reference images. |

Next slice: `odd/tasks/phase-4-correct-set.md`. Reference images stay out.

## P0 — the app does not exist without these

1. **DONE — Active workout screen** (`app/workout/[id].tsx`). Add an exercise from the catalogue, render `SetRow`s pre-filled from `getLastSetsForExercise`, confirm a set in one tap, correct it through `ValueSheet`, close the session.
   Evidence: every competitor's core loop is this screen; ours is a placeholder.
   Real building blocks: `sessionRepository` (7 methods, all tested), `SetRow`, `ValueSheet`, `Stepper`.
   Missing: a `repeatSession`-style clone (see P1-1), nothing else.

2. **DONE — Resume banner on Hoy.** If `getActiveSession()` returns a session, the primary CTA must say "Continuar entrenamiento" and route into it.
   Evidence: reported data loss in Strong and Fitbod when a session is abandoned by navigation.
   Status: `getActiveSession()` exists and is tested; this is wiring only.

3. **DONE (dev build) — Rest timer with a background notification.** The countdown now starts on set completion and is derived from a wall-clock deadline (`restUntil`), so it stays correct after the app is backgrounded or the interval is throttled. **The background notification is blocked**: `expo-notifications@58.1.6` throws `Cannot find native module 'ExpoTopicSubscriptionModule'` when evaluated in Expo Go, and the throw surfaces as a global uncaught error that a dynamic import cannot catch. `Constants.executionEnvironment` does not identify Expo Go here either. Now that the project builds its own APK (`npx expo run:android`, JDK 21 from Android Studio's JBR), `expo-notifications` is reinstated: the timer schedules one local notification on set confirm, cancels and reschedules on `+15 s`, and cancels on skip or session close. Jest cannot load it, so the file/share side lives in `src/features/settings/export-backup.ts`-style isolation.

4. **DONE — Previous-session sub-label.** A muted `Ant: 80 kg × 8` line under the exercise header so the lifter sees the target without leaving the screen.
   Evidence: reviewers of the anchor app revolted when an update hid previous sets.
   Status: data available through `getLastSetsForExercise`; render only.

## P1 — closes real gaps, after the loop works

1. **Repeat last workout.** *Not implemented* — the report was wrong. Requires a new `SessionRepository.repeatSession(sourceSessionId)` that clones exercises and set structure in one transaction, plus a test.
2. **DONE — JSON export/import.** All six tables to a versioned file (`BACKUP_VERSION`), exported through the system share sheet, imported by replacing the database after a destructive confirm. Four tests cover the round trip, restore into an empty database, replacement versus merge, and rejection of foreign or newer files.
3. **Custom exercise creation**, surfaced when a catalogue search returns nothing. `createCustom` already exists and is tested.
4. **Warmup toggle in `ValueSheet`.** Column `is_warmup` and PR filtering already exist; only the control is missing.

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
