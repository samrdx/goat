import { computePrCandidates } from '@/domain/pr';
import { totalTimedSeconds } from '@/domain/timed-set';
import type { TimedSet, WorkoutSet } from '@/domain/types';
import { sessionVolume } from '@/domain/volume';

function timed(durationSeconds: number, rounds: number | null = null): TimedSet {
  return {
    id: `t${durationSeconds}`,
    sessionExerciseId: 'sx1',
    setNumber: 1,
    durationSeconds,
    rounds,
    blockName: null,
    completedAt: '2026-12-14T10:00:00.000Z',
  };
}

describe('timed sets in the domain', () => {
  it('adds up the seconds of every timed set', () => {
    expect(totalTimedSeconds([])).toBe(0);
    expect(totalTimedSeconds([timed(45), timed(480, 4)])).toBe(525);
  });

  it('never feeds volume or personal records: they only take weighted sets', () => {
    const strength: WorkoutSet = {
      id: 's1',
      sessionExerciseId: 'sx1',
      setNumber: 1,
      weightKg: 100,
      reps: 5,
      rir: null,
      isWarmup: false,
      completedAt: '2026-12-14T10:00:00.000Z',
    };

    expect(sessionVolume([strength])).toBe(500);
    expect(computePrCandidates([strength]).map((candidate) => candidate.setId)).toEqual([
      's1',
      's1',
      's1',
    ]);
  });
});
