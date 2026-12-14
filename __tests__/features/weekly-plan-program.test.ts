import { SEED_EXERCISES } from '@/data/seed/exercises';
import { normalizeExerciseKey } from '@/domain/exercise-name';
import { isValidRoutineTarget, isValidTimedBlock } from '@/domain/routine';
import {
  applyRoutineToActiveSession,
  CATALOGUE_ROUTINES,
  TRAINING_PROGRAMS,
} from '@/features/routines/routines-data';
import { blockSeconds, formatTarget } from '@/features/workout/routine-targets';

const program = TRAINING_PROGRAMS.find((candidate) => candidate.id === 'mi-plan-lv');
if (!program) throw new Error('the program «Mi plan L–V» is missing');

const day = (id: string) => {
  const found = program.routines.find((routine) => routine.id === id);
  if (!found) throw new Error(`missing day ${id}`);
  return found;
};

/** «Press banca 4 × 6–8 reps» style summary of one day, for a readable diff. */
function summary(id: string): string[] {
  return (day(id).targets ?? []).map((entry) => {
    const group = entry.supersetGroup ? ` [${entry.supersetGroup}]` : '';
    const alternatives = entry.alternatives.length ? ` ~ ${entry.alternatives.join(' / ')}` : '';
    return `${entry.exerciseName} ${entry.sets} × ${formatTarget(entry)}${group}${alternatives}`;
  });
}

describe('program «Mi plan L–V» (S2)', () => {
  it('has the title and five days in order', () => {
    expect(program.title).toBe('Mi plan L–V');
    expect(program.routines.map((routine) => routine.name)).toEqual([
      'Torso A',
      'Pierna A',
      'HIIT y brazos',
      'Torso B',
      'Pierna B',
    ]);
  });

  it('maps Lunes to Viernes onto its five days as the weekly plan', () => {
    expect(program.weeklyPlan).toEqual({
      1: 'plan-lv-torso-a',
      2: 'plan-lv-pierna-a',
      3: 'plan-lv-hiit-brazos',
      4: 'plan-lv-torso-b',
      5: 'plan-lv-pierna-b',
    });
    for (const id of Object.values(program.weeklyPlan ?? {})) {
      expect(CATALOGUE_ROUTINES.some((routine) => routine.id === id)).toBe(true);
    }
  });

  it('Lunes — Torso A: strength, superset with alternative, HIIT finisher', () => {
    expect(summary('plan-lv-torso-a')).toEqual([
      'Press banca 4 × 6–8 reps ~ Press plano con mancuernas',
      'Dominadas 4 × 8–10 reps ~ Jalón al pecho',
      'Press militar con mancuernas 3 × 8–10 reps',
      'Remo con barra 3 × 10–12 reps ~ Remo en polea baja',
      'Curl con barra 3 × 10–12 reps [superserie-1]',
      'Fondos en paralelas 3 × 10–12 reps [superserie-1] ~ Extensión de tríceps en polea',
    ]);
    expect(day('plan-lv-torso-a').timedBlocks).toEqual([
      {
        name: 'Finisher HIIT',
        rounds: 4,
        restSeconds: 20,
        intervals: [
          { exerciseName: 'Kettlebell swing', workSeconds: 40 },
          { exerciseName: 'Mountain climbers', workSeconds: 40 },
        ],
      },
    ]);
  });

  it('Martes — Pierna A: per-leg lunges and timed planks', () => {
    expect(summary('plan-lv-pierna-a')).toEqual([
      'Sentadilla trasera 4 × 6–8 reps ~ Prensa 45',
      'Peso muerto rumano 3 × 8–10 reps',
      'Zancadas caminando 3 × 10 reps por pierna',
      'Extensión de cuádriceps 3 × 12–15 reps',
      'Elevación de gemelos de pie 4 × 12–15 reps',
      'Plancha con peso 3 × 45 s ~ Plancha RKC',
      'Elevación de piernas colgado 3 × 12–15 reps',
    ]);
    expect(day('plan-lv-pierna-a').timedBlocks).toBeUndefined();
  });

  it('Miércoles — HIIT y brazos: superset and the bootcamp circuit', () => {
    expect(summary('plan-lv-hiit-brazos')).toEqual([
      'Elevaciones laterales 4 × 12–15 reps',
      'Face pull 3 × 15 reps',
      'Curl martillo 3 × 12 reps [superserie-1]',
      'Press francés 3 × 12 reps [superserie-1]',
    ]);
    expect(day('plan-lv-hiit-brazos').timedBlocks).toEqual([
      {
        name: 'Circuito Bootcamp',
        rounds: 4,
        restSeconds: 15,
        intervals: [
          { exerciseName: 'Burpees', workSeconds: 45 },
          { exerciseName: 'Battle ropes', workSeconds: 45 },
          { exerciseName: 'Sentadilla goblet', workSeconds: 45 },
          { exerciseName: 'Flexiones', workSeconds: 45 },
        ],
      },
    ]);
  });

  it('Jueves — Torso B: superset and core', () => {
    expect(summary('plan-lv-torso-b')).toEqual([
      'Remo con mancuerna 4 × 8–10 reps ~ Remo en T',
      'Press inclinado con mancuernas 4 × 8–10 reps',
      'Jalón al pecho agarre neutro 3 × 10–12 reps',
      'Aperturas en polea 3 × 12–15 reps ~ Peck deck',
      'Curl inclinado 3 × 12 reps [superserie-1]',
      'Patada de tríceps en polea 3 × 12 reps [superserie-1]',
      'Rueda abdominal 3 × 10–12 reps ~ Rollout con barra',
      'Crunch en polea alta 3 × 15 reps',
    ]);
  });

  it('Viernes — Pierna B: per-leg split squat and the treadmill finisher', () => {
    expect(summary('plan-lv-pierna-b')).toEqual([
      'Peso muerto convencional 4 × 5–6 reps ~ Peso muerto con barra hexagonal',
      'Sentadilla búlgara 3 × 8–10 reps por pierna ~ Sentadilla goblet',
      'Curl femoral acostado 4 × 10–12 reps ~ Curl femoral sentado',
      'Hip thrust 3 × 10–12 reps',
      'Elevación de gemelos sentado 4 × 15 reps',
    ]);
    expect(day('plan-lv-pierna-b').timedBlocks).toEqual([
      {
        name: 'Finisher caminadora',
        rounds: 10,
        restSeconds: 30,
        intervals: [{ exerciseName: 'Caminadora', workSeconds: 30 }],
      },
    ]);
  });

  it('keeps the finishers at the minutes the owner wrote: 8, 16 and 10', () => {
    const minutes = (id: string) =>
      (day(id).timedBlocks ?? []).map((block) => blockSeconds(block) / 60);

    expect(minutes('plan-lv-torso-a')).toEqual([8]);
    expect(minutes('plan-lv-hiit-brazos')).toEqual([16]);
    expect(minutes('plan-lv-pierna-b')).toEqual([10]);
  });

  it('writes only valid targets and blocks', () => {
    for (const routine of program.routines) {
      for (const entry of routine.targets ?? []) expect(isValidRoutineTarget(entry)).toBe(true);
      for (const block of routine.timedBlocks ?? []) expect(isValidTimedBlock(block)).toBe(true);
    }
  });

  it('names every exercise, alternative and interval exactly as the seeded catalogue does', () => {
    const seeded = new Set(SEED_EXERCISES.map((exercise) => exercise.name));
    const names = program.routines.flatMap((routine) => [
      ...routine.exerciseNames,
      ...(routine.targets ?? []).flatMap((entry) => [entry.exerciseName, ...entry.alternatives]),
      ...(routine.timedBlocks ?? []).flatMap((block) =>
        block.intervals.map((interval) => interval.exerciseName),
      ),
    ]);

    expect(names.filter((name) => !seeded.has(name))).toEqual([]);
  });

  it('lists in exerciseNames every target and every block exercise, without repeats', () => {
    for (const routine of program.routines) {
      const expected = [
        ...(routine.targets ?? []).map((entry) => entry.exerciseName),
        ...(routine.timedBlocks ?? []).flatMap((block) =>
          block.intervals.map((interval) => interval.exerciseName),
        ),
      ];
      expect(routine.exerciseNames).toEqual(expected);
      const keys = routine.exerciseNames.map(normalizeExerciseKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('carries targets and blocks into the catalogue routines the streak reads', () => {
    const torsoA = CATALOGUE_ROUTINES.find((routine) => routine.id === 'plan-lv-torso-a');

    expect(torsoA?.targets).toHaveLength(6);
    expect(torsoA?.timedBlocks).toHaveLength(1);
  });
});

describe('applyRoutineToActiveSession with a program day', () => {
  it('still adds the exercises in order and stores the routine id with setRoutine', async () => {
    const added: string[] = [];
    const setRoutine = jest.fn(() => Promise.resolve());
    const ids = new Map(SEED_EXERCISES.map((exercise, index) => [exercise.name, `id-${index}`]));

    const result = await applyRoutineToActiveSession(
      {
        exercise: {
          listAll: () => Promise.resolve([...ids].map(([name, id]) => ({ id, name }))),
        },
        session: {
          getActiveSession: () => Promise.resolve({ id: 's1' }),
          addExerciseToSession: (_sessionId: string, exerciseId: string) => {
            added.push(exerciseId);
            return Promise.resolve();
          },
          setRoutine,
        },
      },
      day('plan-lv-torso-a'),
      's1',
    );

    expect(result).toEqual({ status: 'applied', added: 8, skipped: [] });
    expect(added).toEqual(day('plan-lv-torso-a').exerciseNames.map((name) => ids.get(name)));
    expect(setRoutine).toHaveBeenCalledWith('s1', 'plan-lv-torso-a');
  });
});
