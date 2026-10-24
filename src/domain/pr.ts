import type { PersonalRecordKind, WorkoutSet } from './types';

/** Epley's one-rep-max estimate: `weight * (1 + reps / 30)`. */
export const EPLEY_DIVISOR = 30;

/**
 * Estimates the heaviest weight the lifter could move once.
 *
 * Returns 0 for sets that cannot produce an estimate (no reps, no weight), so a
 * stray input never produces a PR that beats a real one.
 */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) {
    return 0;
  }
  return weightKg * (1 + reps / EPLEY_DIVISOR);
}

export interface PrCandidate {
  kind: PersonalRecordKind;
  value: number;
  setId: string;
}

function workingSets(sets: readonly WorkoutSet[]): WorkoutSet[] {
  return sets.filter((set) => !set.isWarmup && set.reps > 0 && set.weightKg > 0);
}

/**
 * Computes the best candidate for each PR kind in one pass.
 *
 * `max_reps_at_weight` stores the rep count; the weight it was done at lives in
 * the referenced set, so the UI can render "12 reps @ 80 kg" without
 * duplicating data.
 */
export function computePrCandidates(sets: readonly WorkoutSet[]): PrCandidate[] {
  const [first, ...rest] = workingSets(sets);
  if (!first) {
    return [];
  }

  let heaviest = first;
  let mostReps = first;
  let bestEstimate = { set: first, value: estimateOneRepMax(first.weightKg, first.reps) };

  for (const set of rest) {
    if (set.weightKg > heaviest.weightKg) {
      heaviest = set;
    }
    if (set.reps > mostReps.reps) {
      mostReps = set;
    }
    const estimate = estimateOneRepMax(set.weightKg, set.reps);
    if (estimate > bestEstimate.value) {
      bestEstimate = { set, value: estimate };
    }
  }

  return [
    { kind: 'max_weight', value: heaviest.weightKg, setId: heaviest.id },
    { kind: 'max_reps_at_weight', value: mostReps.reps, setId: mostReps.id },
    { kind: 'best_1rm_estimate', value: bestEstimate.value, setId: bestEstimate.set.id },
  ];
}
