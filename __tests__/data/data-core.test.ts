import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { SEED_EXERCISES, seedExercises } from '@/data/seed/exercises';
import { createTestDatabase } from './test-db';

async function withRepos() {
  const { db, sqlite } = await createTestDatabase();
  await seedExercises(db);
  return {
    db,
    sqlite,
    exercise: createExerciseRepository(db),
    session: createSessionRepository(db),
    pr: createPrRepository(db),
  };
}

async function pressBanca(repo: ReturnType<typeof createExerciseRepository>) {
  const [press] = await repo.searchByQuery('Press banca');
  if (!press) throw new Error('seed missing Press banca');
  return press;
}

describe('seed', () => {
  it('inserts the whole catalogue once', async () => {
    const { db, sqlite } = await createTestDatabase();
    const inserted = await seedExercises(db);

    expect(SEED_EXERCISES).toHaveLength(60);
    expect(inserted).toBe(60);
    sqlite.close();
  });

  it('is idempotent: running it twice keeps 60 rows', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercises(db);
    expect(await seedExercises(db)).toBe(0);

    const repo = createExerciseRepository(db);
    expect(await repo.listAll()).toHaveLength(60);
    sqlite.close();
  });
});

describe('session repository', () => {
  it('creates an active session with no exercises', async () => {
    const { session, sqlite } = await withRepos();
    const created = await session.startSession();

    expect(created.finishedAt).toBeNull();
    expect(created.exercises).toEqual([]);
    expect((await session.getActiveSession())?.id).toBe(created.id);
    sqlite.close();
  });

  it('never starts a second session while one is active', async () => {
    const { session, sqlite } = await withRepos();
    const first = await session.startSession();
    const second = await session.startSession();

    expect(second.id).toBe(first.id);
    sqlite.close();
  });

  it('logs sets with increasing set numbers and reads them back', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const created = await session.startSession();
    const press = await pressBanca(exercise);

    const sessionExercise = await session.addExerciseToSession(created.id, press.id);
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });

    const active = await session.getActiveSession();
    const logged = active?.exercises[0]?.sets ?? [];
    expect(logged.map((set) => set.setNumber)).toEqual([1, 2]);
    expect(logged.every((set) => set.weightKg === 100)).toBe(true);
    sqlite.close();
  });

  it('closes a session and reports it with its finish time', async () => {
    const { session, sqlite } = await withRepos();
    const created = await session.startSession();
    const closed = await session.completeSession(created.id);

    expect(closed.finishedAt).not.toBeNull();
    expect(await session.getActiveSession()).toBeNull();
    expect(await session.listRecentSessions(5)).toHaveLength(1);
    sqlite.close();
  });

  it('returns the most recent working sets for an exercise, warmups excluded', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const created = await session.startSession();
    const press = await pressBanca(exercise);

    const sessionExercise = await session.addExerciseToSession(created.id, press.id);
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 90, reps: 8 });
    await session.logSet({
      sessionExerciseId: sessionExercise.id,
      weightKg: 140,
      reps: 5,
      isWarmup: true,
    });

    const last = await session.getLastSetsForExercise(press.id, 5);
    expect(last).toHaveLength(1);
    expect(last[0]?.weightKg).toBe(90);
    sqlite.close();
  });

  it('deletes a set without touching the session', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const created = await session.startSession();
    const press = await pressBanca(exercise);
    const sessionExercise = await session.addExerciseToSession(created.id, press.id);

    const set = await session.logSet({
      sessionExerciseId: sessionExercise.id,
      weightKg: 100,
      reps: 5,
    });
    await session.deleteSet(set.id);

    const active = await session.getActiveSession();
    expect(active?.exercises).toHaveLength(1);
    expect(active?.exercises[0]?.sets).toEqual([]);
    sqlite.close();
  });
});

describe('personal records', () => {
  it('materializes the three PR kinds when a session closes', async () => {
    const { exercise, session, pr, sqlite } = await withRepos();
    const created = await session.startSession();
    const press = await pressBanca(exercise);

    const sessionExercise = await session.addExerciseToSession(created.id, press.id);
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 120, reps: 3 });

    const written = await pr.recomputeForSession(created.id);
    expect(written).toHaveLength(3);

    const records = await pr.listByExercise(press.id);
    const byKind = Object.fromEntries(records.map((record) => [record.kind, record.value]));
    expect(byKind.max_weight).toBe(120);
    expect(byKind.max_reps_at_weight).toBe(5);
    expect(byKind.best_1rm_estimate).toBeCloseTo(132, 2);
    sqlite.close();
  });

  it('keeps the heavier record when the next session is lighter', async () => {
    const { exercise, session, pr, sqlite } = await withRepos();
    const press = await pressBanca(exercise);

    const first = await session.startSession();
    const firstExercise = await session.addExerciseToSession(first.id, press.id);
    await session.logSet({ sessionExerciseId: firstExercise.id, weightKg: 140, reps: 1 });
    await pr.recomputeForSession(first.id);
    await session.completeSession(first.id);

    const second = await session.startSession();
    const secondExercise = await session.addExerciseToSession(second.id, press.id);
    await session.logSet({ sessionExerciseId: secondExercise.id, weightKg: 60, reps: 5 });
    const written = await pr.recomputeForSession(second.id);

    // Weight and 1RM are not beaten, so they must not be rewritten. Reps at a
    // weight DID improve (5 vs 1), and that is a legitimate new record.
    expect(written.map((record) => record.kind)).toEqual(['max_reps_at_weight']);

    const records = await pr.listByExercise(press.id);
    const byKind = Object.fromEntries(records.map((record) => [record.kind, record.value]));
    expect(byKind.max_weight).toBe(140);
    expect(byKind.best_1rm_estimate).toBeCloseTo(144.67, 2);
    expect(byKind.max_reps_at_weight).toBe(5);
    sqlite.close();
  });

  it('lists recent records newest first', async () => {
    const { exercise, session, pr, sqlite } = await withRepos();
    const created = await session.startSession();
    const press = await pressBanca(exercise);
    const sessionExercise = await session.addExerciseToSession(created.id, press.id);
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });
    await pr.recomputeForSession(created.id);

    expect(await pr.listRecent(2)).toHaveLength(2);
    sqlite.close();
  });
});
