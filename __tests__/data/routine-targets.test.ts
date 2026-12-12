import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import type { RoutineExerciseTarget, SavedRoutine, TimedBlock } from '@/domain/routine';
import { createTestDatabase } from './test-db';

const TARGETS: RoutineExerciseTarget[] = [
  {
    exerciseName: 'Press de banca plano',
    sets: 4,
    reps: { min: 6, max: 8 },
    seconds: null,
    perLeg: false,
    supersetGroup: null,
    alternatives: ['Press con mancuernas'],
  },
  {
    exerciseName: 'Curl de bíceps con barra',
    sets: 3,
    reps: { min: 10, max: 12 },
    seconds: null,
    perLeg: false,
    supersetGroup: 'A',
    alternatives: [],
  },
  {
    exerciseName: 'Fondos en paralelas',
    sets: 3,
    reps: { min: 10, max: 12 },
    seconds: null,
    perLeg: false,
    supersetGroup: 'A',
    alternatives: ['Extensión en polea'],
  },
  {
    exerciseName: 'Zancadas caminando',
    sets: 3,
    reps: { min: 10, max: 10 },
    seconds: null,
    perLeg: true,
    supersetGroup: null,
    alternatives: [],
  },
  {
    exerciseName: 'Plancha abdominal',
    sets: 3,
    reps: null,
    seconds: 45,
    perLeg: false,
    supersetGroup: null,
    alternatives: [],
  },
];

const BLOCKS: TimedBlock[] = [
  {
    name: 'Finisher HIIT',
    rounds: 4,
    intervals: [
      { exerciseName: 'Kettlebell Swings', workSeconds: 40 },
      { exerciseName: 'Mountain Climbers', workSeconds: 40 },
    ],
    restSeconds: 20,
  },
];

function routine(overrides: Partial<SavedRoutine> = {}): SavedRoutine {
  return {
    id: 'torso-a',
    name: 'Torso A',
    subtitle: 'Empuje y espalda',
    exerciseNames: TARGETS.map((target) => target.exerciseName),
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    createdAt: '2026-12-14T10:00:00.000Z',
    ...overrides,
  };
}

describe('routine targets and timed blocks', () => {
  it('round-trips targets and timed blocks, keeping exerciseNames and order', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    const input = routine({ targets: TARGETS, timedBlocks: BLOCKS });

    const saved = await repository.save(input);

    expect(saved).toEqual(input);
    expect(saved.exerciseNames).toEqual(TARGETS.map((target) => target.exerciseName));
    await expect(repository.list()).resolves.toEqual([input]);
    sqlite.close();
  });

  it('reads a routine saved without a program with no targets and no blocks keys', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);

    const saved = await repository.save(routine());

    expect(saved).toEqual(routine());
    expect(saved).not.toHaveProperty('targets');
    expect(saved).not.toHaveProperty('timedBlocks');
    sqlite.close();
  });

  it('reads a row written before the columns existed as no targets and no blocks', async () => {
    const { db, sqlite } = await createTestDatabase();
    sqlite
      .prepare(
        'insert into saved_routines (id, name, subtitle, level, goal, equipment, exercise_names, created_at) values (?,?,?,?,?,?,?,?)',
      )
      .run(
        'old',
        'Vieja',
        '3 días',
        'beginner',
        'general',
        'gym',
        '["Sentadilla"]',
        '2026-10-30T10:00:00.000Z',
      );

    const [old] = await createRoutineRepository(db).list();

    expect(old).toMatchObject({ id: 'old', exerciseNames: ['Sentadilla'] });
    expect(old).not.toHaveProperty('targets');
    expect(old).not.toHaveProperty('timedBlocks');
    sqlite.close();
  });

  it('replaces the program when a routine is saved again', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    await repository.save(routine({ targets: TARGETS, timedBlocks: BLOCKS }));

    const edited = await repository.save(
      routine({ targets: TARGETS.slice(0, 1), timedBlocks: [] }),
    );

    expect(edited.targets).toEqual(TARGETS.slice(0, 1));
    expect(edited).not.toHaveProperty('timedBlocks');
    sqlite.close();
  });

  it('rejects an invalid target and changes nothing', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    const before = await repository.save(routine({ targets: TARGETS }));
    const broken = { ...TARGETS[0], sets: 0 } as RoutineExerciseTarget;

    await expect(repository.save(routine({ name: 'Otra', targets: [broken] }))).rejects.toThrow(
      'La rutina tiene un objetivo de ejercicio inválido.',
    );

    await expect(repository.list()).resolves.toEqual([before]);
    sqlite.close();
  });

  it('rejects an invalid timed block and changes nothing', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    const broken = { ...BLOCKS[0], rounds: 0 } as TimedBlock;

    await expect(repository.save(routine({ timedBlocks: [broken] }))).rejects.toThrow(
      'La rutina tiene un bloque cronometrado inválido.',
    );

    await expect(repository.list()).resolves.toEqual([]);
    sqlite.close();
  });

  it('degrades a corrupt program cell to empty without hiding the routine', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    await repository.save(routine({ targets: TARGETS, timedBlocks: BLOCKS }));
    sqlite.prepare("update saved_routines set targets = '{bad', timed_blocks = '[1]'").run();

    const [stored] = await repository.list();

    expect(stored).toMatchObject({ id: 'torso-a' });
    expect(stored).not.toHaveProperty('targets');
    expect(stored).not.toHaveProperty('timedBlocks');
    sqlite.close();
  });
});
