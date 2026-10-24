import type { WorkoutSet } from './types';

/**
 * Total tonnage of a session: every completed working set's weight times reps.
 * Warmup sets are excluded because they are not training volume.
 */
export function sessionVolume(sets: readonly WorkoutSet[]): number {
  return sets.reduce((total, set) => {
    if (set.isWarmup) {
      return total;
    }
    return total + set.weightKg * set.reps;
  }, 0);
}
