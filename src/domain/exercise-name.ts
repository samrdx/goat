/**
 * Reduces an exercise name to the key used to match names written differently.
 *
 * Routines and the catalogue spell the same exercise in slightly different
 * ways ("Curl de bíceps" and "curl bíceps"), so both sides are compared through
 * this key. It is the same rule `applyRoutineToActiveSession` applies, kept
 * here as a pure function so domain code can share it.
 */
export function normalizeExerciseKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\bde\b/g, '')
    .replace(/\s+/g, ' ');
}
