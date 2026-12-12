import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import { createWeeklyPlanRepository } from '@/data/repositories/weekly-plan.repository.impl';
import { routineIdForDate } from '@/domain/weekly-plan';
import { createTestDatabase } from './test-db';

describe('weekly plan repository', () => {
  it('starts empty', async () => {
    const { db, sqlite } = await createTestDatabase();

    await expect(createWeeklyPlanRepository(db).get()).resolves.toEqual({});
    sqlite.close();
  });

  it('maps weekdays to routine ids and reads them back', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createWeeklyPlanRepository(db);

    await repository.set(1, 'torso-a');
    await repository.set(7, 'descanso');

    await expect(repository.get()).resolves.toEqual({ 1: 'torso-a', 7: 'descanso' });
    sqlite.close();
  });

  it('replaces the routine of a weekday instead of adding a second one', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createWeeklyPlanRepository(db);
    await repository.set(2, 'pierna-a');

    await repository.set(2, 'pierna-b');

    await expect(repository.get()).resolves.toEqual({ 2: 'pierna-b' });
    expect(sqlite.prepare('select count(*) as total from weekly_plan').get()).toEqual({ total: 1 });
    sqlite.close();
  });

  it('clears one weekday and treats clearing an empty day as a no-op', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createWeeklyPlanRepository(db);
    await repository.set(1, 'torso-a');
    await repository.set(2, 'pierna-a');

    await repository.clear(1);
    await expect(repository.clear(5)).resolves.toBeUndefined();

    await expect(repository.get()).resolves.toEqual({ 2: 'pierna-a' });
    sqlite.close();
  });

  it.each([0, 8, 1.5, -1])('rejects weekday %s and changes nothing', async (weekday) => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createWeeklyPlanRepository(db);
    await repository.set(1, 'torso-a');

    await expect(repository.set(weekday, 'x')).rejects.toThrow(
      'El día de la semana debe ser un entero de 1 (lunes) a 7 (domingo).',
    );
    await expect(repository.clear(weekday)).rejects.toThrow(
      'El día de la semana debe ser un entero de 1 (lunes) a 7 (domingo).',
    );

    await expect(repository.get()).resolves.toEqual({ 1: 'torso-a' });
    sqlite.close();
  });

  it('rejects a blank routine id and changes nothing', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createWeeklyPlanRepository(db);

    await expect(repository.set(1, '  ')).rejects.toThrow(
      'La rutina del plan no puede estar vacía.',
    );

    await expect(repository.get()).resolves.toEqual({});
    sqlite.close();
  });

  it('answers the routine of a date from the stored plan', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createWeeklyPlanRepository(db);
    await repository.set(1, 'torso-a');

    const plan = await repository.get();

    expect(routineIdForDate(new Date(2026, 11, 14, 8), plan)).toBe('torso-a');
    expect(routineIdForDate(new Date(2026, 11, 15, 8), plan)).toBeNull();
    sqlite.close();
  });

  it('drops the plan entries of a routine when that routine is deleted', async () => {
    const { db, sqlite } = await createTestDatabase();
    const plan = createWeeklyPlanRepository(db);
    const routines = createRoutineRepository(db);
    await routines.save({
      id: 'torso-a',
      name: 'Torso A',
      subtitle: '',
      exerciseNames: [],
      level: 'intermediate',
      goal: 'hypertrophy',
      equipment: 'gym',
      createdAt: '2026-12-14T10:00:00.000Z',
    });
    await plan.set(1, 'torso-a');
    await plan.set(2, 'pierna-a');

    await routines.remove('torso-a');

    await expect(plan.get()).resolves.toEqual({ 2: 'pierna-a' });
    sqlite.close();
  });
});
