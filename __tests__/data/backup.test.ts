import { buildBackup, importBackup, parseBackup } from '@/data/backup';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { createTestDatabase } from './test-db';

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

  it('rejects a file that is not a Goat backup', () => {
    expect(() => parseBackup('{"app":"other"}')).toThrow(/no es un respaldo de Goat/);
    expect(() => parseBackup('not json')).toThrow();
    expect(() => parseBackup('{"app":"goat","version":99,"tables":{}}')).toThrow(
      /versión más nueva/,
    );
  });
});
