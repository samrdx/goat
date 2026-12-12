import { buildBackup, importBackup, parseBackup } from '@/data/backup';
import { createBodyWeightRepository } from '@/data/repositories/body-weight.repository.impl';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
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
    expect(backup.version).toBe(3);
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
    expect(backup.version).toBe(3);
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

  it('still accepts versions 2 and 3 and rejects version 4 with the existing error', () => {
    expect(() => parseBackup('{"app":"goat","version":2,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":3,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":4,"tables":{}}')).toThrow(
      'El respaldo es de una versión más nueva de la app.',
    );
  });

  it('exports body weights as version 3 and restores them into an empty database', async () => {
    const source = await createTestDatabase();
    const repository = createBodyWeightRepository(source.db);
    await repository.record('2026-12-10', 82.5);
    await repository.record('2026-12-11', 82);
    const expected = await repository.listBetween('2026-12-01', '2026-12-31');

    const backup = await buildBackup(source.db);
    source.sqlite.close();
    expect(backup.version).toBe(3);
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

  it('rejects a version above 3 and leaves stored data unchanged', async () => {
    const target = await createTestDatabase();
    const repository = createBodyWeightRepository(target.db);
    const before = await repository.record('2026-12-11', 82);
    const future = JSON.stringify({
      app: 'goat',
      version: 4,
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
