import { computePrCandidates, estimateOneRepMax } from '@/domain/pr';
import type { PersonalRecordKind, WorkoutSet } from '@/domain/types';
import { sessionVolume } from '@/domain/volume';

function set(overrides: Partial<WorkoutSet> & { weightKg: number; reps: number }): WorkoutSet {
  return {
    id: 's1',
    sessionExerciseId: 'se1',
    setNumber: 1,
    rir: null,
    isWarmup: false,
    completedAt: '2026-10-24T10:00:00.000Z',
    ...overrides,
  };
}

describe('estimateOneRepMax', () => {
  it('applies the Epley formula', () => {
    expect(estimateOneRepMax(100, 1)).toBeCloseTo(103.33, 2);
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.67, 2);
    expect(estimateOneRepMax(60, 10)).toBeCloseTo(80, 2);
  });

  it('never decreases when weight or reps increase', () => {
    const base = estimateOneRepMax(100, 5);
    expect(estimateOneRepMax(105, 5)).toBeGreaterThan(base);
    expect(estimateOneRepMax(100, 6)).toBeGreaterThan(base);
  });

  it('returns 0 for a set with no reps or no weight', () => {
    expect(estimateOneRepMax(100, 0)).toBe(0);
    expect(estimateOneRepMax(0, 5)).toBe(0);
    expect(estimateOneRepMax(-20, 5)).toBe(0);
  });
});

describe('computePrCandidates', () => {
  const sets = [
    set({ id: 'warmup', setNumber: 1, weightKg: 140, reps: 10, isWarmup: true }),
    set({ id: 'a', setNumber: 2, weightKg: 100, reps: 5 }),
    set({ id: 'b', setNumber: 3, weightKg: 120, reps: 3 }),
    set({ id: 'c', setNumber: 4, weightKg: 80, reps: 12 }),
  ];

  it('ignores warmup sets for every kind', () => {
    const kinds: PersonalRecordKind[] = ['max_weight', 'max_reps_at_weight', 'best_1rm_estimate'];
    const values = computePrCandidates(sets);
    expect(values.map((candidate) => candidate.kind).sort()).toEqual(kinds.sort());
    expect(values.every((candidate) => candidate.setId !== 'warmup')).toBe(true);
  });

  it('reports the heaviest set as max_weight', () => {
    const candidate = computePrCandidates(sets).find((c) => c.kind === 'max_weight');
    expect(candidate).toEqual({ kind: 'max_weight', value: 120, setId: 'b' });
  });

  it('reports the highest rep set as max_reps_at_weight', () => {
    const candidate = computePrCandidates(sets).find((c) => c.kind === 'max_reps_at_weight');
    expect(candidate).toEqual({ kind: 'max_reps_at_weight', value: 12, setId: 'c' });
  });

  it('reports the best Epley estimate as best_1rm_estimate', () => {
    const candidate = computePrCandidates(sets).find((c) => c.kind === 'best_1rm_estimate');
    // 120 * (1 + 3/30) = 132 beats 100 * (1 + 5/30) = 116.67 and 80 * (1 + 12/30) = 112
    expect(candidate?.setId).toBe('b');
    expect(candidate?.value).toBeCloseTo(132, 2);
  });

  it('returns nothing for an empty session', () => {
    expect(computePrCandidates([])).toEqual([]);
  });
});

describe('sessionVolume', () => {
  it('sums weight times reps for completed working sets only', () => {
    const volume = sessionVolume([
      set({ id: 'warmup', weightKg: 140, reps: 10, isWarmup: true }),
      set({ id: 'a', weightKg: 100, reps: 5 }),
      set({ id: 'b', weightKg: 120, reps: 3 }),
    ]);
    expect(volume).toBe(100 * 5 + 120 * 3);
  });

  it('is zero for an empty session', () => {
    expect(sessionVolume([])).toBe(0);
  });
});
