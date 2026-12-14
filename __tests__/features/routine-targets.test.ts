import type { RoutineExerciseTarget, SavedRoutine, TimedBlock } from '@/domain/routine';
import type { SessionExercise, TimedSet, WorkoutSession, WorkoutSet } from '@/domain/types';
import {
  blockExerciseNames,
  blockSlug,
  blockSummary,
  findFinishedBlockSet,
  formatTarget,
  matchTargets,
  missingPlanItems,
} from '@/features/workout/routine-targets';

function target(overrides: Partial<RoutineExerciseTarget> & { exerciseName: string }) {
  return {
    sets: 3,
    reps: { min: 8, max: 10 },
    seconds: null,
    perLeg: false,
    supersetGroup: null,
    alternatives: [],
    ...overrides,
  } satisfies RoutineExerciseTarget;
}

let counter = 0;
function set(): WorkoutSet {
  counter += 1;
  return {
    id: `set-${counter}`,
    sessionExerciseId: 'x',
    setNumber: counter,
    weightKg: 20,
    reps: 8,
    rir: null,
    isWarmup: false,
    completedAt: '2026-12-07T21:00:00.000Z',
  };
}
function timed(blockName: string | null, durationSeconds: number, rounds: number | null) {
  counter += 1;
  return {
    id: `timed-${counter}`,
    sessionExerciseId: 'x',
    setNumber: counter,
    durationSeconds,
    rounds,
    blockName,
    completedAt: '2026-12-07T21:00:00.000Z',
  } satisfies TimedSet;
}
function exercise(
  id: string,
  exerciseId: string,
  sets: WorkoutSet[] = [],
  timedSets: TimedSet[] = [],
): SessionExercise {
  return { id, sessionId: 's', exerciseId, position: 0, notes: null, sets, timedSets };
}

const NAMES: Record<string, string> = {
  bench: 'Press banca',
  dumbbell: 'Press plano con mancuernas',
  pull: 'Dominadas',
  lat: 'Jalón al pecho',
  plank: 'Plancha con peso',
  swing: 'Kettlebell swing',
};

describe('formatTarget', () => {
  it('writes a reps range, a single rep count and seconds', () => {
    expect(formatTarget(target({ exerciseName: 'a', reps: { min: 6, max: 8 } }))).toBe('6–8 reps');
    expect(formatTarget(target({ exerciseName: 'a', reps: { min: 15, max: 15 } }))).toBe('15 reps');
    expect(formatTarget(target({ exerciseName: 'a', reps: null, seconds: 45 }))).toBe('45 s');
  });

  it('adds «por pierna» for a per-leg target', () => {
    expect(
      formatTarget(target({ exerciseName: 'a', reps: { min: 10, max: 10 }, perLeg: true })),
    ).toBe('10 reps por pierna');
  });
});

describe('matchTargets', () => {
  const targets = [
    target({ exerciseName: 'Press banca', alternatives: ['Press plano con mancuernas'] }),
    target({ exerciseName: 'Dominadas', alternatives: ['Jalón al pecho'] }),
  ];

  it('binds a session exercise to the target of its own name', () => {
    const matches = matchTargets(targets, [exercise('a', 'bench'), exercise('b', 'pull')], NAMES);

    expect(matches.get('a')).toMatchObject({ index: 0, viaAlternative: false });
    expect(matches.get('b')).toMatchObject({ index: 1, viaAlternative: false });
  });

  it('binds an alternative to the target it stands in for', () => {
    const matches = matchTargets(targets, [exercise('a', 'dumbbell'), exercise('b', 'lat')], NAMES);

    expect(matches.get('a')).toMatchObject({ index: 0, viaAlternative: true });
    expect(matches.get('b')).toMatchObject({ index: 1, viaAlternative: true });
  });

  it('prefers the exercise with the target name over an alternative of the same target', () => {
    const matches = matchTargets(
      targets,
      [exercise('a', 'dumbbell'), exercise('b', 'bench')],
      NAMES,
    );

    expect(matches.get('b')).toMatchObject({ index: 0, viaAlternative: false });
    expect(matches.has('a')).toBe(false);
  });

  it('leaves exercises outside the routine unmatched', () => {
    expect(matchTargets(targets, [exercise('a', 'swing')], NAMES).size).toBe(0);
  });
});

describe('blockSummary and blockSlug', () => {
  const block = (overrides: Partial<TimedBlock>): TimedBlock => ({
    name: 'Finisher HIIT',
    rounds: 4,
    restSeconds: 20,
    intervals: [{ exerciseName: 'Kettlebell swing', workSeconds: 40 }],
    ...overrides,
  });

  it('writes rounds, work and rest, with the exercise count when there are several', () => {
    expect(blockSummary(block({}))).toBe('4 rondas · 40 s / 20 s');
    expect(
      blockSummary(
        block({
          intervals: [
            { exerciseName: 'a', workSeconds: 45 },
            { exerciseName: 'b', workSeconds: 45 },
          ],
          restSeconds: 15,
        }),
      ),
    ).toBe('4 rondas · 2 ejercicios · 45 s / 15 s');
  });

  it('leaves out a rest of 0, says «1 ronda» and flags mixed work times', () => {
    expect(blockSummary(block({ rounds: 1, restSeconds: 0 }))).toBe('1 ronda · 40 s');
    expect(
      blockSummary(
        block({
          intervals: [
            { exerciseName: 'a', workSeconds: 30 },
            { exerciseName: 'b', workSeconds: 60 },
          ],
        }),
      ),
    ).toBe('4 rondas · 2 ejercicios · tiempos distintos / 20 s');
  });

  it('makes a test-id friendly slug', () => {
    expect(blockSlug(block({ name: 'Finisher caminadora' }))).toBe('finisher-caminadora');
  });
});

describe('blockExerciseNames', () => {
  it('lists the normalized names of every interval of the blocks', () => {
    const blocks: TimedBlock[] = [
      {
        name: 'HIIT',
        rounds: 4,
        restSeconds: 20,
        intervals: [{ exerciseName: 'Kettlebell swing', workSeconds: 40 }],
      },
    ];

    expect([...blockExerciseNames(blocks)]).toEqual(['kettlebell swing']);
  });
});

describe('missingPlanItems', () => {
  const routine: SavedRoutine = {
    id: 'r',
    name: 'Torso A',
    subtitle: '',
    exerciseNames: ['Press banca', 'Dominadas', 'Plancha con peso', 'Kettlebell swing'],
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    createdAt: '',
    targets: [
      target({
        exerciseName: 'Press banca',
        sets: 4,
        alternatives: ['Press plano con mancuernas'],
      }),
      target({ exerciseName: 'Dominadas', sets: 2, alternatives: ['Jalón al pecho'] }),
      target({ exerciseName: 'Plancha con peso', sets: 2, reps: null, seconds: 45 }),
    ],
    timedBlocks: [
      {
        name: 'Finisher HIIT',
        rounds: 4,
        restSeconds: 20,
        intervals: [{ exerciseName: 'Kettlebell swing', workSeconds: 40 }],
      },
    ],
  };
  const session = (exercises: SessionExercise[]): WorkoutSession => ({
    id: 's',
    name: null,
    startedAt: '2026-12-07T21:00:00.000Z',
    finishedAt: null,
    notes: null,
    routineId: 'r',
    targetOverrides: {},
    exercises,
  });

  it('lists each target with the sets still missing and the unfinished block', () => {
    const missing = missingPlanItems(
      routine,
      session([
        exercise('a', 'bench', [set(), set()]),
        exercise('b', 'lat', [set(), set()]),
        exercise('c', 'plank', [], [timed(null, 45, null)]),
        exercise('d', 'swing'),
      ]),
      NAMES,
    );

    expect(missing).toEqual([
      'Press banca (faltan 2 series)',
      'Plancha con peso (falta 1 serie)',
      'Finisher HIIT (temporizador)',
    ]);
  });

  it('lists a target whose exercise was never added with all its sets', () => {
    const missing = missingPlanItems(routine, session([]), NAMES);

    expect(missing).toContain('Dominadas (faltan 2 series)');
  });

  it('is empty when every target set and every block is done', () => {
    const done = session([
      exercise('a', 'dumbbell', [set(), set(), set(), set()]),
      exercise('b', 'pull', [set(), set()]),
      exercise('c', 'plank', [], [timed(null, 45, null), timed(null, 45, null)]),
      exercise('d', 'swing', [], [timed('Finisher HIIT', 480, 4)]),
    ]);

    expect(missingPlanItems(routine, done, NAMES)).toEqual([]);
  });

  it('does not count warm-up sets or an unfinished partial block run', () => {
    const warm = { ...set(), isWarmup: true };
    const missing = missingPlanItems(
      routine,
      session([
        exercise('a', 'bench', [warm, set(), set(), set()]),
        exercise('b', 'pull', [set(), set()]),
        exercise('c', 'plank', [], [timed(null, 45, null), timed(null, 45, null)]),
        exercise('d', 'swing', [], [timed('Finisher HIIT', 200, 2)]),
      ]),
      NAMES,
    );

    expect(missing).toEqual(['Press banca (falta 1 serie)', 'Finisher HIIT (temporizador)']);
  });
});

describe('findFinishedBlockSet', () => {
  const block: TimedBlock = {
    name: 'Finisher HIIT',
    rounds: 4,
    restSeconds: 20,
    intervals: [{ exerciseName: 'Kettlebell swing', workSeconds: 40 }],
  };

  it('returns the timed set that finished the block, by rounds or by duration', () => {
    const byRounds = timed('Finisher HIIT', 100, 4);
    const byDuration = timed('Finisher HIIT', 240, null);
    const partial = timed('Finisher HIIT', 100, 2);

    expect(findFinishedBlockSet(block, [exercise('d', 'swing', [], [partial, byRounds])])).toBe(
      byRounds,
    );
    expect(findFinishedBlockSet(block, [exercise('d', 'swing', [], [byDuration])])).toBe(
      byDuration,
    );
    expect(findFinishedBlockSet(block, [exercise('d', 'swing', [], [partial])])).toBeNull();
  });
});
