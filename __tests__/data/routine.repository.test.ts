import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import type { SavedRoutine } from '@/domain/routine';
import { createTestDatabase } from './test-db';

function routine(overrides: Partial<SavedRoutine> = {}): SavedRoutine {
  return {
    id: 'routine_1',
    name: 'Torso / Pierna',
    subtitle: '4 días · Intermedio',
    exerciseNames: ['Sentadilla', 'Press banca', 'Remo con barra'],
    level: 'intermediate',
    goal: 'hypertrophy',
    equipment: 'gym',
    createdAt: '2026-10-30T10:00:00.000Z',
    ...overrides,
  };
}

function countRows(sqlite: { prepare(sql: string): { get(): unknown } }): number {
  const row = sqlite.prepare('select count(*) as total from saved_routines').get() as {
    total: number;
  };
  return row.total;
}

describe('routine repository', () => {
  it('lists nothing before a routine is saved', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);

    await expect(repository.list()).resolves.toEqual([]);
    sqlite.close();
  });

  it('round-trips every field and keeps the exercise order', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    const input = routine({
      exerciseNames: ['Peso muerto', 'Dominadas', 'Press militar', 'Curl de bíceps'],
      level: 'advanced',
      goal: 'strength',
      equipment: 'dumbbell',
    });

    const saved = await repository.save(input);

    expect(saved).toEqual(input);
    await expect(repository.list()).resolves.toEqual([input]);
    sqlite.close();
  });

  it('lists the newest routine first by createdAt', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    const oldest = routine({ id: 'routine_old', createdAt: '2026-10-01T08:00:00.000Z' });
    const newest = routine({ id: 'routine_new', createdAt: '2026-10-29T08:00:00.000Z' });
    const middle = routine({ id: 'routine_mid', createdAt: '2026-10-15T08:00:00.000Z' });

    await repository.save(oldest);
    await repository.save(newest);
    await repository.save(middle);

    const ids = (await repository.list()).map((item) => item.id);
    expect(ids).toEqual(['routine_new', 'routine_mid', 'routine_old']);
    sqlite.close();
  });

  it('upserts on the id and returns the stored row without duplicating it', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    await repository.save(routine());
    const edited = routine({ name: 'Torso / Pierna v2', exerciseNames: ['Hip thrust'] });

    const stored = await repository.save(edited);

    expect(stored).toEqual(edited);
    expect(countRows(sqlite)).toBe(1);
    await expect(repository.list()).resolves.toEqual([edited]);
    sqlite.close();
  });

  it('removes by id and ignores an id that does not exist', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createRoutineRepository(db);
    const kept = routine({ id: 'routine_kept' });
    await repository.save(kept);
    await repository.save(routine({ id: 'routine_gone' }));

    await repository.remove('routine_gone');
    await expect(repository.remove('routine_gone')).resolves.toBeUndefined();
    await expect(repository.remove('never_existed')).resolves.toBeUndefined();

    await expect(repository.list()).resolves.toEqual([kept]);
    expect(countRows(sqlite)).toBe(1);
    sqlite.close();
  });
});
