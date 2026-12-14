import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { sessionActivityAt } from '@/domain/session';
import { sessionVolume } from '@/domain/volume';
import { createTestDatabase } from './test-db';

async function setup() {
  const { db, sqlite } = await createTestDatabase();
  const exercises = createExerciseRepository(db);
  const sessions = createSessionRepository(db);
  const press = await exercises.createCustom({
    name: 'Press banca',
    primaryMuscle: 'chest',
    equipment: 'barbell',
  });
  const treadmill = await exercises.createCustom({
    name: 'Caminadora',
    primaryMuscle: 'quads',
    equipment: 'machine',
  });
  const session = await sessions.startSession();
  const pressSx = await sessions.addExerciseToSession(session.id, press.id);
  const treadmillSx = await sessions.addExerciseToSession(session.id, treadmill.id);
  return { db, sqlite, sessions, exercises, session, press, pressSx, treadmillSx };
}

describe('timed sets', () => {
  it('logs a timed set with duration, rounds and block name, without weight or reps', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();

    const logged = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 600,
      rounds: 10,
      blockName: 'Sprints',
    });

    expect(logged).toMatchObject({
      sessionExerciseId: treadmillSx.id,
      setNumber: 1,
      durationSeconds: 600,
      rounds: 10,
      blockName: 'Sprints',
    });
    expect(Number.isNaN(Date.parse(logged.completedAt))).toBe(false);
    const hydrated = await sessions.getById(session.id);
    expect(hydrated?.exercises[1]?.timedSets).toEqual([logged]);
    expect(hydrated?.exercises[1]?.sets).toEqual([]);
    sqlite.close();
  });

  it('defaults rounds and block name to null and numbers timed sets in order', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();

    const first = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 45,
    });
    const second = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 50,
    });

    expect(first).toMatchObject({ setNumber: 1, rounds: null, blockName: null });
    expect(second.setNumber).toBe(2);
    const hydrated = await sessions.getById(session.id);
    expect(hydrated?.exercises[1]?.timedSets.map((set) => set.durationSeconds)).toEqual([45, 50]);
    sqlite.close();
  });

  it('numbers a new timed set after the highest number, not the count, once a non-last set is removed', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();
    const first = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 30,
    });
    await sessions.logTimedSet({ sessionExerciseId: treadmillSx.id, durationSeconds: 40 });
    await sessions.logTimedSet({ sessionExerciseId: treadmillSx.id, durationSeconds: 50 });

    await sessions.removeTimedSet(first.id);
    const next = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 60,
    });

    expect(next.setNumber).toBe(4);
    const hydrated = await sessions.getById(session.id);
    expect(hydrated?.exercises[1]?.timedSets.map((set) => set.setNumber)).toEqual([2, 3, 4]);
    sqlite.close();
  });

  it('numbers a new strength set after the highest number once a non-last set is unchecked', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();
    const first = await sessions.logSet({
      sessionExerciseId: treadmillSx.id,
      weightKg: 20,
      reps: 8,
    });
    await sessions.logSet({ sessionExerciseId: treadmillSx.id, weightKg: 20, reps: 8 });
    await sessions.logSet({ sessionExerciseId: treadmillSx.id, weightKg: 20, reps: 8 });

    await sessions.deleteSet(first.id);
    const next = await sessions.logSet({
      sessionExerciseId: treadmillSx.id,
      weightKg: 22.5,
      reps: 8,
    });

    expect(next.setNumber).toBe(4);
    const hydrated = await sessions.getById(session.id);
    expect(hydrated?.exercises[1]?.sets.map((set) => set.setNumber)).toEqual([2, 3, 4]);
    sqlite.close();
  });

  it('hydrates exercises with no timed sets as an empty list', async () => {
    const { sqlite, sessions, session } = await setup();

    const hydrated = await sessions.getById(session.id);

    expect(hydrated?.exercises.map((exercise) => exercise.timedSets)).toEqual([[], []]);
    sqlite.close();
  });

  it.each([
    [
      'zero seconds',
      { durationSeconds: 0 },
      'La duración debe ser un entero de segundos mayor a 0.',
    ],
    [
      'fractional seconds',
      { durationSeconds: 4.5 },
      'La duración debe ser un entero de segundos mayor a 0.',
    ],
    [
      'negative seconds',
      { durationSeconds: -3 },
      'La duración debe ser un entero de segundos mayor a 0.',
    ],
    [
      'zero rounds',
      { durationSeconds: 60, rounds: 0 },
      'Las rondas deben ser un entero mayor a 0.',
    ],
  ])('rejects %s and stores nothing', async (_label, input, message) => {
    const { sqlite, sessions, treadmillSx } = await setup();

    await expect(
      sessions.logTimedSet({ sessionExerciseId: treadmillSx.id, ...input }),
    ).rejects.toThrow(message);

    expect(sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({ total: 0 });
    sqlite.close();
  });

  it('rejects an unknown session exercise and stores nothing', async () => {
    const { sqlite, sessions } = await setup();

    await expect(
      sessions.logTimedSet({ sessionExerciseId: 'nope', durationSeconds: 30 }),
    ).rejects.toThrow('Unknown session exercise: nope');

    expect(sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({ total: 0 });
    sqlite.close();
  });

  it('removes a timed set and leaves strength sets alone; a missing id is a no-op', async () => {
    const { sqlite, sessions, session, pressSx, treadmillSx } = await setup();
    const strength = await sessions.logSet({
      sessionExerciseId: pressSx.id,
      weightKg: 100,
      reps: 5,
    });
    const timedSet = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 60,
    });

    await sessions.removeTimedSet(timedSet.id);
    await expect(sessions.removeTimedSet('missing')).resolves.toBeUndefined();

    const hydrated = await sessions.getById(session.id);
    expect(hydrated?.exercises[1]?.timedSets).toEqual([]);
    expect(hydrated?.exercises[0]?.sets).toEqual([strength]);
    sqlite.close();
  });

  it('removes timed sets with their exercise and with their session', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();
    await sessions.logTimedSet({ sessionExerciseId: treadmillSx.id, durationSeconds: 60 });

    await sessions.removeExerciseFromSession(treadmillSx.id);
    expect(sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({ total: 0 });

    const other = await sessions.addExerciseToSession(session.id, treadmillSx.exerciseId);
    await sessions.logTimedSet({ sessionExerciseId: other.id, durationSeconds: 60 });
    await sessions.deleteSession(session.id);
    expect(sqlite.prepare('select count(*) as total from timed_sets').get()).toEqual({ total: 0 });
    sqlite.close();
  });

  it('keeps timed sets out of volume, personal records and last-set suggestions', async () => {
    const { db, sqlite, sessions, session, press, pressSx, treadmillSx } = await setup();
    await sessions.logSet({ sessionExerciseId: pressSx.id, weightKg: 100, reps: 5 });
    await sessions.logTimedSet({ sessionExerciseId: treadmillSx.id, durationSeconds: 600 });
    await sessions.logTimedSet({ sessionExerciseId: pressSx.id, durationSeconds: 30 });

    const finished = await sessions.completeSession(session.id);
    await createPrRepository(db).recomputeForSession(session.id);

    const allSets = finished.exercises.flatMap((exercise) => exercise.sets);
    expect(allSets).toHaveLength(1);
    expect(sessionVolume(allSets)).toBe(500);
    const records = await createPrRepository(db).listByExercise(press.id);
    expect(records.map((record) => [record.kind, record.value]).sort()).toEqual([
      ['best_1rm_estimate', 100 * (1 + 5 / 30)],
      ['max_reps_at_weight', 5],
      ['max_weight', 100],
    ]);
    await expect(sessions.getLastSetsForExercise(press.id, 5)).resolves.toHaveLength(1);
    sqlite.close();
  });

  it('counts a session with only a timed set as having logged work', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();
    await sessions.logTimedSet({ sessionExerciseId: treadmillSx.id, durationSeconds: 600 });
    await sessions.completeSession(session.id);

    expect((await sessions.listFinishedSessions(10)).map((item) => item.id)).toEqual([session.id]);
    expect((await sessions.listRecentSessions(10)).map((item) => item.id)).toEqual([session.id]);
    sqlite.close();
  });

  it('takes a timed set as the last activity of a session', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();
    const logged = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 60,
    });

    const hydrated = await sessions.getById(session.id);

    expect(hydrated ? sessionActivityAt(hydrated) : null).toBe(logged.completedAt);
    sqlite.close();
  });

  it('does not discard an abandoned session that only has a timed set; it closes at that set', async () => {
    const { sqlite, sessions, session, treadmillSx } = await setup();
    const logged = await sessions.logTimedSet({
      sessionExerciseId: treadmillSx.id,
      durationSeconds: 60,
    });

    const report = await sessions.closeAbandonedSessions(0);

    expect(report).toEqual({ closed: [session.id], discarded: [] });
    expect((await sessions.getById(session.id))?.finishedAt).toBe(logged.completedAt);
    sqlite.close();
  });

  it('does not change a strength-only session: the same hydrated sets as before', async () => {
    const { sqlite, sessions, session, pressSx } = await setup();
    const strength = await sessions.logSet({
      sessionExerciseId: pressSx.id,
      weightKg: 60,
      reps: 10,
    });

    const hydrated = await sessions.getById(session.id);

    expect(hydrated?.exercises[0]?.sets).toEqual([strength]);
    expect(Object.keys(strength).sort()).toEqual([
      'completedAt',
      'id',
      'isWarmup',
      'reps',
      'rir',
      'sessionExerciseId',
      'setNumber',
      'weightKg',
    ]);
    sqlite.close();
  });
});
