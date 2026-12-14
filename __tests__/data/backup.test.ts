import { buildBackup, importBackup, parseBackup } from '@/data/backup';
import { createBodyWeightRepository } from '@/data/repositories/body-weight.repository.impl';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { createWeeklyPlanRepository } from '@/data/repositories/weekly-plan.repository.impl';
import type { SavedRoutine } from '@/domain/routine';
import { createTestDatabase } from './test-db';

const SAVED_ROUTINE: SavedRoutine = {
  id: 'routine_ppl',
  name: 'Push Pull Legs',
  subtitle: '6 días · Avanzado',
  exerciseNames: ['Press banca', 'Dominadas', 'Sentadilla'],
  level: 'advanced',
  goal: 'hypertrophy',
  equipment: 'gym',
  createdAt: '2026-10-30T10:00:00.000Z',
};

describe('backup', () => {
  it('exports every table and survives a JSON round trip', async () => {
    const { db, sqlite } = await createTestDatabase();
    const exercises = createExerciseRepository(db);
    const sessions = createSessionRepository(db);

    await exercises.createCustom({
      name: 'Press banca',
      primaryMuscle: 'chest',
      equipment: 'barbell',
    });
    const session = await sessions.startSession();
    const [press] = await exercises.searchByQuery('Press banca');
    if (!press) throw new Error('missing exercise');
    const sessionExercise = await sessions.addExerciseToSession(session.id, press.id);
    await sessions.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });

    const backup = await buildBackup(db);
    expect(backup.app).toBe('goat');
    expect(backup.tables.exercises).toHaveLength(1);
    expect(backup.tables.sessions).toHaveLength(1);
    expect(backup.tables.sets).toHaveLength(1);

    const restored = parseBackup(JSON.stringify(backup));
    expect(restored.tables.sets).toEqual(backup.tables.sets);
    sqlite.close();
  });

  it('restores a backup into an empty database', async () => {
    const source = await createTestDatabase();
    const exercises = createExerciseRepository(source.db);
    const sessions = createSessionRepository(source.db);
    await exercises.createCustom({ name: 'Remo', primaryMuscle: 'back', equipment: 'barbell' });
    const session = await sessions.startSession();
    const [remo] = await exercises.searchByQuery('Remo');
    if (!remo) throw new Error('missing exercise');
    const sessionExercise = await sessions.addExerciseToSession(session.id, remo.id);
    await sessions.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 80, reps: 10 });

    const backup = await buildBackup(source.db);
    source.sqlite.close();

    const target = await createTestDatabase();
    await importBackup(target.db, backup);

    const restoredExercises = await createExerciseRepository(target.db).listAll();
    const restoredSessions = await createSessionRepository(target.db).listRecentSessions(5);
    expect(restoredExercises.map((exercise) => exercise.name)).toEqual(['Remo']);
    expect(restoredSessions).toHaveLength(1);
    expect(restoredSessions[0]?.exercises[0]?.sets[0]?.weightKg).toBe(80);
    target.sqlite.close();
  });

  it('replaces existing data instead of merging it', async () => {
    const source = await createTestDatabase();
    await createExerciseRepository(source.db).createCustom({
      name: 'Sentadilla',
      primaryMuscle: 'quads',
      equipment: 'barbell',
    });
    const backup = await buildBackup(source.db);
    source.sqlite.close();

    const target = await createTestDatabase();
    await createExerciseRepository(target.db).createCustom({
      name: 'Otro ejercicio',
      primaryMuscle: 'core',
      equipment: 'bodyweight',
    });
    await importBackup(target.db, backup);

    const names = (await createExerciseRepository(target.db).listAll()).map(
      (exercise) => exercise.name,
    );
    expect(names).toEqual(['Sentadilla']);
    target.sqlite.close();
  });

  it('exports saved routines and restores them into an empty database', async () => {
    const source = await createTestDatabase();
    await createRoutineRepository(source.db).save(SAVED_ROUTINE);

    const backup = await buildBackup(source.db);
    source.sqlite.close();
    expect(backup.tables.savedRoutines).toHaveLength(1);

    const target = await createTestDatabase();
    await importBackup(target.db, parseBackup(JSON.stringify(backup)));

    await expect(createRoutineRepository(target.db).list()).resolves.toEqual([SAVED_ROUTINE]);
    expect(backup.version).toBe(5);
    target.sqlite.close();
  });

  it('imports a version 1 file written before saved routines existed', async () => {
    const legacy = JSON.stringify({
      app: 'goat',
      version: 1,
      exportedAt: '2026-10-01T10:00:00.000Z',
      tables: {
        exercises: [
          {
            id: 'ex1',
            name: 'Remo',
            primaryMuscle: 'back',
            equipment: 'barbell',
            isCustom: true,
            createdAt: '2026-10-01T09:00:00.000Z',
          },
        ],
        sessions: [],
        sessionExercises: [],
        sets: [],
        personalRecords: [],
        settings: [],
      },
    });
    const target = await createTestDatabase();
    await createRoutineRepository(target.db).save(SAVED_ROUTINE);

    await expect(importBackup(target.db, parseBackup(legacy))).resolves.toBeUndefined();

    const names = (await createExerciseRepository(target.db).listAll()).map(
      (exercise) => exercise.name,
    );
    expect(names).toEqual(['Remo']);
    await expect(createRoutineRepository(target.db).list()).resolves.toEqual([]);
    target.sqlite.close();
  });

  it('exports the routine of a session and restores it from a v2 file', async () => {
    const source = await createTestDatabase();
    const sessionRepository = createSessionRepository(source.db);
    const started = await sessionRepository.startSession();
    await sessionRepository.setRoutine(started.id, 'routine_ppl');

    const backup = await buildBackup(source.db);
    source.sqlite.close();
    expect(backup.version).toBe(5);
    expect(backup.tables.sessions).toEqual([
      expect.objectContaining({ id: started.id, routineId: 'routine_ppl' }),
    ]);

    const target = await createTestDatabase();
    await importBackup(target.db, parseBackup(JSON.stringify(backup)));

    await expect(createSessionRepository(target.db).getById(started.id)).resolves.toMatchObject({
      routineId: 'routine_ppl',
    });
    target.sqlite.close();
  });

  it('imports a version 1 file with sessions and leaves routineId null', async () => {
    const legacy = JSON.stringify({
      app: 'goat',
      version: 1,
      exportedAt: '2026-10-01T10:00:00.000Z',
      tables: {
        exercises: [],
        sessions: [
          {
            id: 'se_old',
            name: null,
            startedAt: '2026-10-01T10:00:00.000Z',
            finishedAt: '2026-10-01T11:00:00.000Z',
            notes: null,
          },
        ],
        sessionExercises: [],
        sets: [],
        personalRecords: [],
        settings: [],
      },
    });
    const target = await createTestDatabase();

    await expect(importBackup(target.db, parseBackup(legacy))).resolves.toBeUndefined();

    await expect(createSessionRepository(target.db).getById('se_old')).resolves.toMatchObject({
      id: 'se_old',
      routineId: null,
    });
    target.sqlite.close();
  });

  it('still accepts versions 2 to 5 and rejects version 6 with the existing error', () => {
    expect(() => parseBackup('{"app":"goat","version":2,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":3,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":4,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":5,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":6,"tables":{}}')).toThrow(
      'El respaldo es de una versión más nueva de la app.',
    );
  });

  it('exports body weights as version 5 and restores them into an empty database', async () => {
    const source = await createTestDatabase();
    const repository = createBodyWeightRepository(source.db);
    await repository.record('2026-12-10', 82.5);
    await repository.record('2026-12-11', 82);
    const expected = await repository.listBetween('2026-12-01', '2026-12-31');

    const backup = await buildBackup(source.db);
    source.sqlite.close();
    expect(backup.version).toBe(5);
    expect(backup.tables.bodyWeights).toEqual(expected);

    const target = await createTestDatabase();
    await importBackup(target.db, parseBackup(JSON.stringify(backup)));

    await expect(
      createBodyWeightRepository(target.db).listBetween('2026-12-01', '2026-12-31'),
    ).resolves.toEqual(expected);
    target.sqlite.close();
  });

  it('replaces existing body weights when importing a version 3 file', async () => {
    const source = await createTestDatabase();
    await createBodyWeightRepository(source.db).record('2026-12-11', 82);
    const backup = await buildBackup(source.db);
    source.sqlite.close();

    const target = await createTestDatabase();
    await createBodyWeightRepository(target.db).record('2026-11-01', 90);
    await importBackup(target.db, backup);

    const days = (
      await createBodyWeightRepository(target.db).listBetween('2000-01-01', '2100-01-01')
    ).map((entry) => entry.day);
    expect(days).toEqual(['2026-12-11']);
    target.sqlite.close();
  });

  it.each([1, 2])('imports a version %i file without weights and leaves none', async (version) => {
    const legacy = JSON.stringify({
      app: 'goat',
      version,
      exportedAt: '2026-10-01T10:00:00.000Z',
      tables: {
        exercises: [],
        sessions: [],
        sessionExercises: [],
        sets: [],
        personalRecords: [],
        settings: [],
      },
    });
    const target = await createTestDatabase();
    const repository = createBodyWeightRepository(target.db);
    await repository.record('2026-12-11', 82);

    await expect(importBackup(target.db, parseBackup(legacy))).resolves.toBeUndefined();

    await expect(repository.latest()).resolves.toBeNull();
    target.sqlite.close();
  });

  it('rejects a version above 5 and leaves stored data unchanged', async () => {
    const target = await createTestDatabase();
    const repository = createBodyWeightRepository(target.db);
    const before = await repository.record('2026-12-11', 82);
    const future = JSON.stringify({
      app: 'goat',
      version: 6,
      exportedAt: '2027-01-01T10:00:00.000Z',
      tables: {
        exercises: [],
        sessions: [],
        sessionExercises: [],
        sets: [],
        personalRecords: [],
        settings: [],
        bodyWeights: [],
      },
    });

    expect(() => parseBackup(future)).toThrow('El respaldo es de una versión más nueva de la app.');

    await expect(repository.latest()).resolves.toEqual(before);
    target.sqlite.close();
  });

  it('rejects a file that is not a Goat backup', () => {
    expect(() => parseBackup('{"app":"other"}')).toThrow(/no es un respaldo de Goat/);
    expect(() => parseBackup('not json')).toThrow();
    expect(() => parseBackup('{"app":"goat","version":99,"tables":{}}')).toThrow(
      /versión más nueva/,
    );
  });
});

describe('backup body weight validation on import', () => {
  async function seeded() {
    const target = await createTestDatabase();
    await createBodyWeightRepository(target.db).record('2026-12-01', 80);
    const backup = await buildBackup(target.db);
    return { ...target, backup };
  }

  for (const [label, row] of [
    [
      'a malformed day',
      { id: 'x', day: 'hoy', weightKg: 80, recordedAt: '2026-12-02T10:00:00.000Z' },
    ],
    [
      'a weight out of range',
      { id: 'x', day: '2026-12-02', weightKg: 999, recordedAt: '2026-12-02T10:00:00.000Z' },
    ],
  ] as const) {
    it(`rejects a v3 file with ${label} and changes nothing`, async () => {
      const { db, sqlite, backup } = await seeded();
      const bad = { ...backup, tables: { ...backup.tables, bodyWeights: [row] } };

      await expect(importBackup(db, bad)).rejects.toThrow(
        'El respaldo tiene un peso corporal inválido.',
      );
      expect(await createBodyWeightRepository(db).listBetween('2000-01-01', '2999-12-31')).toEqual(
        (backup.tables.bodyWeights ?? []).map((w) =>
          expect.objectContaining({ day: (w as { day: string }).day }),
        ),
      );
      sqlite.close();
    });
  }

  it('rejects a v3 file with two weights on the same day and changes nothing', async () => {
    const { db, sqlite, backup } = await seeded();
    const twice = [
      { id: 'a', day: '2026-12-03', weightKg: 81, recordedAt: '2026-12-03T10:00:00.000Z' },
      { id: 'b', day: '2026-12-03', weightKg: 82, recordedAt: '2026-12-03T11:00:00.000Z' },
    ];
    const bad = { ...backup, tables: { ...backup.tables, bodyWeights: twice } };

    await expect(importBackup(db, bad)).rejects.toThrow(
      'El respaldo tiene un peso corporal inválido.',
    );
    expect(await createBodyWeightRepository(db).latest()).toEqual(
      expect.objectContaining({ day: '2026-12-01', weightKg: 80 }),
    );
    sqlite.close();
  });
});
describe('backup v4: timed sets, weekly plan and routine programs', () => {
  const PROGRAM_ROUTINE: SavedRoutine = {
    ...SAVED_ROUTINE,
    id: 'torso-a',
    targets: [
      {
        exerciseName: 'Press de banca plano',
        sets: 4,
        reps: { min: 6, max: 8 },
        seconds: null,
        perLeg: false,
        supersetGroup: null,
        alternatives: ['Press con mancuernas'],
      },
    ],
    timedBlocks: [
      {
        name: 'Finisher HIIT',
        rounds: 4,
        intervals: [{ exerciseName: 'Kettlebell Swings', workSeconds: 40 }],
        restSeconds: 20,
      },
    ],
  };

  async function seeded() {
    const source = await createTestDatabase();
    const sessions = createSessionRepository(source.db);
    const treadmill = await createExerciseRepository(source.db).createCustom({
      name: 'Caminadora',
      primaryMuscle: 'quads',
      equipment: 'machine',
    });
    const session = await sessions.startSession();
    const sx = await sessions.addExerciseToSession(session.id, treadmill.id);
    await sessions.logTimedSet({
      sessionExerciseId: sx.id,
      durationSeconds: 600,
      rounds: 10,
      blockName: 'Sprints',
    });
    await createRoutineRepository(source.db).save(PROGRAM_ROUTINE);
    await createWeeklyPlanRepository(source.db).set(1, 'torso-a');
    await createWeeklyPlanRepository(source.db).set(5, 'pierna-b');
    const backup = await buildBackup(source.db);
    const hydrated = await sessions.getById(session.id);
    return { ...source, backup, session: hydrated };
  }

  it('exports the new tables and restores them through a JSON round trip', async () => {
    const { sqlite, backup, session } = await seeded();
    sqlite.close();
    expect(backup.version).toBe(5);
    expect(backup.tables.timedSets).toHaveLength(1);
    expect(backup.tables.weeklyPlan).toHaveLength(2);

    const target = await createTestDatabase();
    await importBackup(target.db, parseBackup(JSON.stringify(backup)));

    const restored = await createSessionRepository(target.db).getById(session?.id ?? '');
    expect(restored).toEqual(session);
    expect(restored?.exercises[0]?.timedSets[0]).toMatchObject({
      durationSeconds: 600,
      rounds: 10,
      blockName: 'Sprints',
    });
    await expect(createWeeklyPlanRepository(target.db).get()).resolves.toEqual({
      1: 'torso-a',
      5: 'pierna-b',
    });
    await expect(createRoutineRepository(target.db).list()).resolves.toEqual([PROGRAM_ROUTINE]);
    target.sqlite.close();
  });

  it('replaces existing timed sets and plan when importing a v4 file', async () => {
    const { sqlite, backup } = await seeded();
    sqlite.close();
    const target = await createTestDatabase();
    const plan = createWeeklyPlanRepository(target.db);
    await plan.set(3, 'old');

    await importBackup(target.db, backup);

    await expect(plan.get()).resolves.toEqual({ 1: 'torso-a', 5: 'pierna-b' });
    expect(target.sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({
      total: 1,
    });
    target.sqlite.close();
  });

  it.each([1, 2, 3])(
    'imports a version %i file with no timed sets or plan and clears the current ones',
    async (version) => {
      const { sqlite, backup } = await seeded();
      sqlite.close();
      const target = await createTestDatabase();
      await importBackup(target.db, backup);
      const legacy = JSON.stringify({
        app: 'goat',
        version,
        exportedAt: '2026-10-01T10:00:00.000Z',
        tables: {
          exercises: [],
          sessions: [],
          sessionExercises: [],
          sets: [],
          personalRecords: [],
          settings: [],
          savedRoutines: [
            {
              id: 'r',
              name: 'Vieja',
              subtitle: '',
              level: 'beginner',
              goal: 'general',
              equipment: 'gym',
              exerciseNames: '["Sentadilla"]',
              createdAt: '2026-10-01T10:00:00.000Z',
            },
          ],
        },
      });

      await expect(importBackup(target.db, parseBackup(legacy))).resolves.toBeUndefined();

      await expect(createWeeklyPlanRepository(target.db).get()).resolves.toEqual({});
      expect(target.sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({
        total: 0,
      });
      const [routine] = await createRoutineRepository(target.db).list();
      expect(routine).toMatchObject({ id: 'r' });
      expect(routine).not.toHaveProperty('targets');
      expect(routine).not.toHaveProperty('timedBlocks');
      target.sqlite.close();
    },
  );

  const validTimed = {
    id: 'ts_x',
    sessionExerciseId: 'PLACEHOLDER',
    setNumber: 1,
    durationSeconds: 60,
    rounds: null,
    blockName: null,
    completedAt: '2026-12-14T10:00:00.000Z',
  };

  it.each([
    [
      'a zero duration',
      (sx: string) => ({ ...validTimed, sessionExerciseId: sx, durationSeconds: 0 }),
      'serie cronometrada',
    ],
    [
      'zero rounds',
      (sx: string) => ({ ...validTimed, sessionExerciseId: sx, rounds: 0 }),
      'serie cronometrada',
    ],
    [
      'a missing session exercise',
      () => ({ ...validTimed, sessionExerciseId: 'nope' }),
      'serie cronometrada',
    ],
  ])(
    'rejects a v4 file with a timed set with %s and changes nothing',
    async (_label, build, _what) => {
      const { db, sqlite, backup } = await seeded();
      const sx = (backup.tables.sessionExercises[0] as { id: string }).id;
      const before = JSON.stringify((await buildBackup(db)).tables);
      const bad = { ...backup, tables: { ...backup.tables, timedSets: [build(sx)] } };

      await expect(importBackup(db, bad)).rejects.toThrow(
        'El respaldo tiene una serie cronometrada inválida.',
      );

      expect(JSON.stringify((await buildBackup(db)).tables)).toBe(before);
      sqlite.close();
    },
  );

  it.each([
    ['weekday 0', [{ weekday: 0, routineId: 'a' }]],
    ['weekday 8', [{ weekday: 8, routineId: 'a' }]],
    ['a blank routine', [{ weekday: 1, routineId: ' ' }]],
    [
      'a repeated weekday',
      [
        { weekday: 2, routineId: 'a' },
        { weekday: 2, routineId: 'b' },
      ],
    ],
  ])('rejects a v4 file with a plan with %s and changes nothing', async (_label, rows) => {
    const { db, sqlite, backup } = await seeded();
    const before = JSON.stringify((await buildBackup(db)).tables);
    const bad = { ...backup, tables: { ...backup.tables, weeklyPlan: rows } };

    await expect(importBackup(db, bad)).rejects.toThrow(
      'El respaldo tiene un plan semanal inválido.',
    );

    expect(JSON.stringify((await buildBackup(db)).tables)).toBe(before);
    sqlite.close();
  });

  it.each([
    ['corrupt targets', { targets: '{bad' }],
    ['an invalid target', { targets: JSON.stringify([{ exerciseName: 'x', sets: 0 }]) }],
    ['an invalid timed block', { timedBlocks: JSON.stringify([{ name: 'x' }]) }],
  ])('rejects a v4 file with a routine with %s and changes nothing', async (_label, patch) => {
    const { db, sqlite, backup } = await seeded();
    const before = JSON.stringify((await buildBackup(db)).tables);
    const [row] = backup.tables.savedRoutines as object[];
    const bad = { ...backup, tables: { ...backup.tables, savedRoutines: [{ ...row, ...patch }] } };

    await expect(importBackup(db, bad)).rejects.toThrow(
      'El respaldo tiene una rutina con un programa inválido.',
    );

    expect(JSON.stringify((await buildBackup(db)).tables)).toBe(before);
    sqlite.close();
  });
});
