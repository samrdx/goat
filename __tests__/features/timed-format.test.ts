import type { TimedSet, WorkoutSession } from '@/domain/types';
import {
  formatTimedDuration,
  setCountLabel,
  timedSetLabel,
} from '@/features/history/session-format';

const timed = (overrides: Partial<TimedSet>): TimedSet => ({
  id: 't1',
  sessionExerciseId: 'x',
  setNumber: 1,
  durationSeconds: 480,
  rounds: null,
  blockName: null,
  completedAt: '2026-12-07T21:00:00.000Z',
  ...overrides,
});

describe('formatTimedDuration', () => {
  it('writes seconds under a minute and m:ss from a minute on', () => {
    expect(formatTimedDuration(45)).toBe('45 s');
    expect(formatTimedDuration(60)).toBe('1:00');
    expect(formatTimedDuration(480)).toBe('8:00');
    expect(formatTimedDuration(605)).toBe('10:05');
    expect(formatTimedDuration(3725)).toBe('62:05');
  });
});

describe('timedSetLabel', () => {
  it('writes the block, the rounds and the duration', () => {
    expect(timedSetLabel(timed({ blockName: 'Finisher HIIT', rounds: 4 }))).toBe(
      'Finisher HIIT · 4 rondas · 8:00',
    );
    expect(timedSetLabel(timed({ blockName: 'Finisher HIIT', rounds: 1 }))).toBe(
      'Finisher HIIT · 1 ronda · 8:00',
    );
  });

  it('leaves out what the set does not have', () => {
    expect(timedSetLabel(timed({ blockName: 'Finisher HIIT', rounds: null }))).toBe(
      'Finisher HIIT · 8:00',
    );
    expect(timedSetLabel(timed({ durationSeconds: 45 }))).toBe('45 s');
    expect(timedSetLabel(timed({ rounds: 3 }))).toBe('3 rondas · 8:00');
  });
});

describe('setCountLabel with timed sets', () => {
  const session = (sets: number, timedSets: number): WorkoutSession => ({
    id: 's',
    name: null,
    startedAt: '2026-12-07T21:00:00.000Z',
    finishedAt: null,
    notes: null,
    routineId: null,
    targetOverrides: {},
    exercises: [
      {
        id: 'e',
        sessionId: 's',
        exerciseId: 'x',
        position: 0,
        notes: null,
        sets: Array.from({ length: sets }, (_, index) => ({
          id: `set-${index}`,
          sessionExerciseId: 'e',
          setNumber: index + 1,
          weightKg: 20,
          reps: 8,
          rir: null,
          isWarmup: false,
          completedAt: '2026-12-07T21:00:00.000Z',
        })),
        timedSets: Array.from({ length: timedSets }, (_, index) =>
          timed({ id: `timed-${index}`, setNumber: index + 1 }),
        ),
      },
    ],
  });

  it('counts timed sets as series', () => {
    expect(setCountLabel(session(2, 1))).toBe('3 series');
    expect(setCountLabel(session(0, 1))).toBe('1 serie');
  });

  it('is unchanged without timed sets', () => {
    expect(setCountLabel(session(2, 0))).toBe('2 series');
  });
});
