import {
  decodeRoutineTargets,
  decodeTimedBlocks,
  isValidRoutineTarget,
  isValidTimedBlock,
  type RoutineExerciseTarget,
  type TimedBlock,
} from '@/domain/routine';

const TARGET: RoutineExerciseTarget = {
  exerciseName: 'Press de banca plano',
  sets: 4,
  reps: { min: 6, max: 8 },
  seconds: null,
  perLeg: false,
  supersetGroup: null,
  alternatives: [],
};

const BLOCK: TimedBlock = {
  name: 'Finisher HIIT',
  rounds: 4,
  intervals: [
    { exerciseName: 'Kettlebell Swings', workSeconds: 40 },
    { exerciseName: 'Mountain Climbers', workSeconds: 40 },
  ],
  restSeconds: 20,
};

describe('routine exercise target validation', () => {
  it('accepts a reps range, a seconds target, supersets, alternatives and per-leg', () => {
    expect(isValidRoutineTarget(TARGET)).toBe(true);
    expect(isValidRoutineTarget({ ...TARGET, reps: { min: 10, max: 10 }, perLeg: true })).toBe(
      true,
    );
    expect(
      isValidRoutineTarget({
        ...TARGET,
        exerciseName: 'Plancha',
        reps: null,
        seconds: 45,
        supersetGroup: 'A',
        alternatives: ['RKC Plank'],
      }),
    ).toBe(true);
  });

  it.each([
    ['a blank name', { exerciseName: '  ' }],
    ['zero sets', { sets: 0 }],
    ['fractional sets', { sets: 2.5 }],
    ['a reversed reps range', { reps: { min: 9, max: 6 } }],
    ['zero reps', { reps: { min: 0, max: 8 } }],
    ['neither reps nor seconds', { reps: null, seconds: null }],
    ['both reps and seconds', { seconds: 45 }],
    ['zero seconds', { reps: null, seconds: 0 }],
    ['a non-boolean per-leg flag', { perLeg: 'yes' }],
    ['a blank superset group', { supersetGroup: '' }],
    ['a blank alternative', { alternatives: ['Dominadas', ' '] }],
  ])('rejects %s', (_label, change) => {
    expect(isValidRoutineTarget({ ...TARGET, ...change })).toBe(false);
  });

  it('rejects things that are not objects', () => {
    expect(isValidRoutineTarget(null)).toBe(false);
    expect(isValidRoutineTarget('Press')).toBe(false);
  });
});

describe('timed block validation', () => {
  it('accepts rounds, ordered intervals and rest, including zero rest', () => {
    expect(isValidTimedBlock(BLOCK)).toBe(true);
    expect(isValidTimedBlock({ ...BLOCK, restSeconds: 0 })).toBe(true);
  });

  it.each([
    ['a blank name', { name: '' }],
    ['zero rounds', { rounds: 0 }],
    ['no intervals', { intervals: [] }],
    ['a blank interval exercise', { intervals: [{ exerciseName: '', workSeconds: 40 }] }],
    ['a zero-second interval', { intervals: [{ exerciseName: 'Burpees', workSeconds: 0 }] }],
    ['negative rest', { restSeconds: -1 }],
    ['fractional rest', { restSeconds: 0.5 }],
  ])('rejects %s', (_label, change) => {
    expect(isValidTimedBlock({ ...BLOCK, ...change })).toBe(false);
  });
});

describe('routine program decoding', () => {
  it('reads a missing cell as no targets and no blocks', () => {
    expect(decodeRoutineTargets(null)).toEqual([]);
    expect(decodeTimedBlocks(null)).toEqual([]);
  });

  it('decodes stored JSON and keeps order', () => {
    const second = { ...TARGET, exerciseName: 'Dominadas' };
    expect(decodeRoutineTargets(JSON.stringify([TARGET, second]))).toEqual([TARGET, second]);
    expect(decodeTimedBlocks(JSON.stringify([BLOCK]))).toEqual([BLOCK]);
  });

  it('returns null for corrupt JSON or invalid entries', () => {
    expect(decodeRoutineTargets('{nope')).toBeNull();
    expect(decodeRoutineTargets('{"a":1}')).toBeNull();
    expect(decodeRoutineTargets(JSON.stringify([{ ...TARGET, sets: 0 }]))).toBeNull();
    expect(decodeTimedBlocks('[{"name":"x"}]')).toBeNull();
  });
});
