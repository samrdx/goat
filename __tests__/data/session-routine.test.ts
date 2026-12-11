import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { exercises, sessionExercises, sessions, sets } from '@/data/schema';
import { createTestDatabase } from './test-db';

async function insertSession(
  db: Awaited<ReturnType<typeof createTestDatabase>>['db'],
  id: string,
  startedAt: string,
  finishedAt: string | null = null,
) {
  await db.insert(sessions).values({ id, name: null, startedAt, finishedAt, notes: null });
}

describe('session routine link', () => {
  it('hydrates routineId as null for a session that never had a routine applied', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createSessionRepository(db);

    const started = await repository.startSession();

    expect(started.routineId).toBeNull();
    await expect(repository.getById(started.id)).resolves.toMatchObject({ routineId: null });
    await expect(repository.getActiveSession()).resolves.toMatchObject({ routineId: null });
    await expect(repository.listOpenSessions(5)).resolves.toMatchObject([{ routineId: null }]);
    sqlite.close();
  });

  describe('setRoutine', () => {
    it('stores the routine and every read path returns it', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      const started = await repository.startSession();

      await expect(repository.setRoutine(started.id, 'routine_ppl')).resolves.toBeUndefined();

      await expect(repository.getById(started.id)).resolves.toMatchObject({
        routineId: 'routine_ppl',
      });
      await expect(repository.getActiveSession()).resolves.toMatchObject({
        routineId: 'routine_ppl',
      });
      await expect(repository.listOpenSessions(5)).resolves.toMatchObject([
        { routineId: 'routine_ppl' },
      ]);
      await expect(repository.listSessionsStartedBetween('0000', '9999')).resolves.toMatchObject([
        { routineId: 'routine_ppl' },
      ]);
      sqlite.close();
    });

    it('keeps the routine on finished sessions and lets the last applied one win', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      await db.insert(exercises).values({
        id: 'ex1',
        name: 'Press banca',
        primaryMuscle: 'chest',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-10-01T09:00:00.000Z',
      });
      const started = await repository.startSession();
      const link = await repository.addExerciseToSession(started.id, 'ex1');
      await repository.logSet({ sessionExerciseId: link.id, weightKg: 80, reps: 5 });

      await repository.setRoutine(started.id, 'routine_a');
      await repository.setRoutine(started.id, 'routine_b');
      await repository.completeSession(started.id);

      await expect(repository.listFinishedSessions(5)).resolves.toMatchObject([
        { id: started.id, routineId: 'routine_b' },
      ]);
      sqlite.close();
    });

    it('clears the routine when given null', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      const started = await repository.startSession();
      await repository.setRoutine(started.id, 'routine_a');

      await repository.setRoutine(started.id, null);

      await expect(repository.getById(started.id)).resolves.toMatchObject({ routineId: null });
      sqlite.close();
    });

    it('rejects an unknown session id and changes nothing', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      const started = await repository.startSession();
      await repository.setRoutine(started.id, 'routine_a');

      await expect(repository.setRoutine('missing', 'routine_b')).rejects.toThrow(
        'Unknown session: missing',
      );

      const rows = sqlite.prepare('select id, routine_id from sessions').all();
      expect(rows).toEqual([{ id: started.id, routine_id: 'routine_a' }]);
      sqlite.close();
    });
  });

  describe('listSessionsStartedBetween', () => {
    const FROM = '2026-12-07T03:00:00.000Z';
    const TO = '2026-12-14T03:00:00.000Z';

    it('includes the lower bound, excludes the upper bound, and orders oldest first', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      await insertSession(db, 'late', '2026-12-13T20:00:00.000Z');
      await insertSession(db, 'before', '2026-12-07T02:59:59.999Z');
      await insertSession(db, 'at-from', FROM, '2026-12-07T04:00:00.000Z');
      await insertSession(db, 'at-to', TO);
      await insertSession(db, 'middle', '2026-12-10T12:00:00.000Z');
      await insertSession(db, 'just-before-to', '2026-12-14T02:59:59.999Z');

      const found = await repository.listSessionsStartedBetween(FROM, TO);

      expect(found.map((session) => session.id)).toEqual([
        'at-from',
        'middle',
        'late',
        'just-before-to',
      ]);
      sqlite.close();
    });

    it('returns open and finished sessions, hydrated with exercises, sets and routine', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      await db.insert(exercises).values({
        id: 'ex1',
        name: 'Press banca',
        primaryMuscle: 'chest',
        equipment: 'barbell',
        isCustom: false,
        createdAt: '2026-10-01T09:00:00.000Z',
      });
      await insertSession(db, 'open', '2026-12-08T10:00:00.000Z');
      await insertSession(db, 'done', '2026-12-09T10:00:00.000Z', '2026-12-09T11:00:00.000Z');
      await repository.addExerciseToSession('done', 'ex1');
      const [link] = await db.select().from(sessionExercises);
      await db.insert(sets).values({
        id: 'set1',
        sessionExerciseId: link?.id ?? '',
        setNumber: 1,
        weightKg: 80,
        reps: 5,
        rir: null,
        isWarmup: false,
        completedAt: '2026-12-09T10:30:00.000Z',
      });
      await repository.setRoutine('done', 'routine_a');

      const found = await repository.listSessionsStartedBetween(FROM, TO);

      expect(found.map((session) => [session.id, session.finishedAt === null])).toEqual([
        ['open', true],
        ['done', false],
      ]);
      expect(found[0]).toMatchObject({ routineId: null, exercises: [] });
      expect(found[1]).toMatchObject({ routineId: 'routine_a' });
      expect(found[1]?.exercises[0]?.sets).toHaveLength(1);
      sqlite.close();
    });

    it('returns an empty list when nothing starts in the window', async () => {
      const { db, sqlite } = await createTestDatabase();
      const repository = createSessionRepository(db);
      await insertSession(db, 'outside', '2026-11-01T10:00:00.000Z');

      await expect(repository.listSessionsStartedBetween(FROM, TO)).resolves.toEqual([]);
      sqlite.close();
    });
  });
});
