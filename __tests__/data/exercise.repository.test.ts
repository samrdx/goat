import { eq } from 'drizzle-orm';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import * as schema from '@/data/schema';
import type { Exercise } from '@/domain/types';
import { createTestDatabase } from './test-db';

describe('exercise repository', () => {
  it('starts empty', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repo = createExerciseRepository(db);

    expect(await repo.listAll()).toEqual([]);
    sqlite.close();
  });

  it('creates a custom exercise and reads it back with its muscle and equipment', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repo = createExerciseRepository(db);

    const created = await repo.createCustom({
      name: 'Sentadilla búlgara',
      primaryMuscle: 'quads',
      equipment: 'dumbbell',
    });

    expect(created.name).toBe('Sentadilla búlgara');
    expect(created.primaryMuscle).toBe('quads');
    expect(created.equipment).toBe('dumbbell');
    expect(created.isCustom).toBe(true);

    const fetched = await repo.getById(created.id);
    expect(fetched).toEqual(created);
    sqlite.close();
  });

  it('finds exercises by partial name, case-insensitively', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repo = createExerciseRepository(db);
    await repo.createCustom({ name: 'Press banca', primaryMuscle: 'chest', equipment: 'barbell' });
    await repo.createCustom({
      name: 'Remo con barra',
      primaryMuscle: 'back',
      equipment: 'barbell',
    });

    const matches = await repo.searchByQuery('BANCA');
    expect(matches.map((exercise: Exercise) => exercise.name)).toEqual(['Press banca']);
    sqlite.close();
  });

  it('filters by muscle group', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repo = createExerciseRepository(db);
    await repo.createCustom({ name: 'Press banca', primaryMuscle: 'chest', equipment: 'barbell' });
    await repo.createCustom({
      name: 'Remo con barra',
      primaryMuscle: 'back',
      equipment: 'barbell',
    });

    const chest = await repo.listByMuscle('chest');
    expect(chest).toHaveLength(1);
    expect(chest[0]?.name).toBe('Press banca');
    sqlite.close();
  });

  it('returns null for an unknown id instead of throwing', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repo = createExerciseRepository(db);
    expect(await repo.getById('nope')).toBeNull();
    sqlite.close();
  });

  it('rejects a duplicate exercise name at the database level', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repo = createExerciseRepository(db);
    await repo.createCustom({ name: 'Press banca', primaryMuscle: 'chest', equipment: 'barbell' });

    await expect(
      repo.createCustom({ name: 'Press banca', primaryMuscle: 'chest', equipment: 'barbell' }),
    ).rejects.toThrow();

    const rows = await db
      .select()
      .from(schema.exercises)
      .where(eq(schema.exercises.name, 'Press banca'));
    expect(rows).toHaveLength(1);
    sqlite.close();
  });
});
