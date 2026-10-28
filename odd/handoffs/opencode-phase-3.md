# Handoff — Phase 3, T3 (integrate)

**Who runs this:** Opencode, on `main`, after `samrdx/pi` and `samrdx/agy` both contain their phase-3 commits.

Do not start T3 while either branch is still at `8183c08` for this slice. Importing `ExerciseDetailScreen` or calling `repeatSession` before those commits lands breaks `main`.

## After both branches exist

1. Merge `samrdx/pi`, then `samrdx/agy`, into the integration branch / `main`. Confirm the only interface diff is `repeatSession` and `updateSet`.
2. Replace the body of `app/exercise/[id].tsx` with a re-export of `ExerciseDetailScreen` from `@/features/exercises/exercise-detail-screen`. Keep the stack header and its back control. Do not set `headerShown: false`.
3. On Hoy (`app/(tabs)/index.tsx`), when there is no active session and `listRecentSessions` returns a finished session, the secondary action is "Repetir último". It calls `repeatSession` with that session id and pushes `/workout/${id}`. If an active session exists, the primary CTA stays "Continuar entrenamiento" and repeat is not offered.
4. Run the focused tests for the touched screens, then `npm test`. Do not add an image column.
