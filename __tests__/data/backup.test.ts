import { buildBackup, importBackup, parseBackup } from '@/data/backup';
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
    expect(backup.version).toBe(2);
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
    expect(backup.version).toBe(2);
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

  it('still accepts version 2 and rejects version 3 with the existing error', () => {
    expect(() => parseBackup('{"app":"goat","version":2,"tables":{}}')).not.toThrow();
    expect(() => parseBackup('{"app":"goat","version":3,"tables":{}}')).toThrow(
      'El respaldo es de una versión más nueva de la app.',
    );
  });

  it('rejects a file that is not a Goat backup', () => {
    expect(() => parseBackup('{"app":"other"}')).toThrow(/no es un respaldo de Goat/);
    expect(() => parseBackup('not json')).toThrow();
    expect(() => parseBackup('{"app":"goat","version":99,"tables":{}}')).toThrow(
      /versión más nueva/,
    );
  });
});
