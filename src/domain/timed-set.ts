import type { TimedSet } from './types';

/** Longest single timed set accepted, in seconds (24 h). */
export const MAX_TIMED_SECONDS = 86_400;
/** Most rounds a timed set can record. */
export const MAX_TIMED_ROUNDS = 999;

export function isValidTimedDuration(seconds: unknown): seconds is number {
  return (
    typeof seconds === 'number' &&
    Number.isInteger(seconds) &&
    seconds >= 1 &&
    seconds <= MAX_TIMED_SECONDS
  );
}

export function isValidTimedRounds(rounds: unknown): rounds is number {
  return (
    typeof rounds === 'number' &&
    Number.isInteger(rounds) &&
    rounds >= 1 &&
    rounds <= MAX_TIMED_ROUNDS
  );
}

/** Total working seconds of timed sets. Timed sets carry no weight, reps or volume. */
export function totalTimedSeconds(timedSets: readonly TimedSet[]): number {
  return timedSets.reduce((total, set) => total + set.durationSeconds, 0);
}
