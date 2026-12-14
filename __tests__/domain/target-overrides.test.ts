import {
  decodeTargetOverrides,
  effectiveTargets,
  type RoutineExerciseTarget,
} from '@/domain/routine';

function target(
  exerciseName: string,
  patch: Partial<RoutineExerciseTarget> = {},
): RoutineExerciseTarget {
  return {
    exerciseName,
    sets: 4,
    reps: { min: 6, max: 8 },
    seconds: null,
    perLeg: false,
    supersetGroup: null,
    alternatives: [],
    ...patch,
  };
}

describe('decodeTargetOverrides', () => {
  it('reads a null cell as no overrides', () => {
    expect(decodeTargetOverrides(null)).toEqual({});
  });

  it('reads a valid map keyed by exercise name', () => {
    const map = {
      'Press banca': target('Press banca', { sets: 3, reps: { min: 8, max: 12 } }),
      Plancha: target('Plancha', { sets: 3, reps: null, seconds: 45, perLeg: true }),
    };

    expect(decodeTargetOverrides(JSON.stringify(map))).toEqual(map);
  });

  it.each([
    ['corrupt JSON', '{bad'],
    ['an array', '[]'],
    ['a scalar', '3'],
    ['an invalid target', JSON.stringify({ 'Press banca': target('Press banca', { sets: 0 }) })],
    ['a target with reps and seconds', JSON.stringify({ x: target('x', { seconds: 30 }) })],
    ['a key that is not the target name', JSON.stringify({ Dominadas: target('Press banca') })],
  ])('returns null for %s', (_label, raw) => {
    expect(decodeTargetOverrides(raw)).toBeNull();
  });
});

describe('effectiveTargets', () => {
  const bench = target('Press banca');
  const rows = target('Remo con barra');

  it('returns the routine targets when there are no overrides', () => {
    expect(effectiveTargets([bench, rows], {})).toEqual([bench, rows]);
  });

  it('replaces a target by normalized name, keeping the routine order', () => {
    const lowered = target('Press banca', { sets: 3, reps: { min: 8, max: 12 } });

    expect(effectiveTargets([bench, rows], { 'PRESS banca': lowered })).toEqual([lowered, rows]);
  });

  it('ignores overrides for exercises the routine does not list and does not mutate input', () => {
    const targets = [bench];
    const result = effectiveTargets(targets, { Sentadilla: target('Sentadilla') });

    expect(result).toEqual([bench]);
    expect(targets).toEqual([bench]);
  });
});
