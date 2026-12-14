import { asc, desc, eq, inArray } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { exercises, sessionExercises, sessions, sets } from '@/data/schema';
import type { WorkoutSession } from '@/domain/types';
import { createTestDatabase } from './test-db';

/**
 * The per-session hydration `listRecentSessions` used before it was batched,
 * kept verbatim as an oracle: the batched version must return exactly this.
 */
async function legacyHydrate(
  db: Database,
  row: typeof sessions.$inferSelect,
): Promise<WorkoutSession> {
  const exerciseRows = await db
    .select()
    .from(sessionExercises)
    .where(eq(sessionExercises.sessionId, row.id))
    .orderBy(asc(sessionExercises.position));
  const ids = exerciseRows.map((exercise) => exercise.id);
  const setRows =
    ids.length === 0
      ? []
      : await db.select().from(sets).where(inArray(sets.sessionExerciseId, ids));
  return {
    id: row.id,
    name: row.name,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    notes: row.notes,
    routineId: row.routineId,
    targetOverrides: {},
    exercises: exerciseRows.map((exercise) => ({
      id: exercise.id,
      sessionId: exercise.sessionId,
      exerciseId: exercise.exerciseId,
      position: exercise.position,
      notes: exercise.notes,
      timedSets: [],
      sets: setRows
        .filter((set) => set.sessionExerciseId === exercise.id)
        .sort((a, b) => a.setNumber - b.setNumber),
    })),
  };
}

async function legacyListRecentSessions(db: Database, limit: number): Promise<WorkoutSession[]> {
  const rows = await db.select().from(sessions).orderBy(desc(sessions.startedAt));
  const hydrated = await Promise.all(rows.map((row) => legacyHydrate(db, row)));
  return hydrated
    .filter((session) => session.exercises.some((exercise) => exercise.sets.length > 0))
    .slice(0, limit);
}

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Seeds `sessionCount` finished sessions with two exercises of three sets each.
 *
 * Rows go in deliberately out of order (sessions shuffled, positions and set
 * numbers reversed) so every ordering the list promises has to come from the
 * repository, never from insertion order.
 */
async function seedHistory(db: Database, sessionCount: number, emptySessionIds: string[] = []) {
  await db.insert(exercises).values([
    {
      id: 'ex_squat',
      name: 'Sentadilla',
      primaryMuscle: 'quads',
      equipment: 'barbell',
      isCustom: false,
      createdAt: '2026-09-01T00:00:00.000Z',
    },
    {
      id: 'ex_bench',
      name: 'Press banca',
      primaryMuscle: 'chest',
      equipment: 'barbell',
      isCustom: false,
      createdAt: '2026-09-01T00:00:00.000Z',
    },
  ]);

  const order = Array.from({ length: sessionCount }, (_, index) => (index * 7) % sessionCount);
  for (const index of order) {
    const sessionId = `se_${pad(index)}`;
    await db.insert(sessions).values({
      id: sessionId,
      startedAt: `2026-10-${pad(index + 1)}T10:00:00.000Z`,
      finishedAt: `2026-10-${pad(index + 1)}T11:00:00.000Z`,
      notes: index % 3 === 0 ? `note ${index}` : null,
    });
    if (emptySessionIds.includes(sessionId)) {
      continue;
    }
    for (const position of [2, 1]) {
      const sessionExerciseId = `sx_${pad(index)}_${position}`;
      await db.insert(sessionExercises).values({
        id: sessionExerciseId,
        sessionId,
        exerciseId: position === 1 ? 'ex_squat' : 'ex_bench',
        position,
        notes: null,
      });
      for (const setNumber of [3, 2, 1]) {
        await db.insert(sets).values({
          id: `st_${pad(index)}_${position}_${setNumber}`,
          sessionExerciseId,
          setNumber,
          weightKg: 60 + index + setNumber,
          reps: 5 + setNumber,
          rir: setNumber === 3 ? null : 2,
          isWarmup: setNumber === 1,
          completedAt: `2026-10-${pad(index + 1)}T10:${pad(position * 10 + setNumber)}:00.000Z`,
        });
      }
    }
  }
}

function captureStatements() {
  const statements: string[] = [];
  return {
    statements,
    onStatement: (statement: string) => statements.push(statement),
    reads: () => statements.filter((statement) => /^\s*select/i.test(statement)),
    reset: () => statements.splice(0, statements.length),
  };
}

describe('session history hydration', () => {
  it('returns 20 sessions x 2 exercises x 3 sets fully hydrated and ordered', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedHistory(db, 20);

    const list = await createSessionRepository(db).listRecentSessions(20);

    expect(list.map((session) => session.id)).toEqual(
      Array.from({ length: 20 }, (_, index) => `se_${pad(19 - index)}`),
    );
    for (const session of list) {
      expect(session.exercises.map((exercise) => exercise.position)).toEqual([1, 2]);
      expect(session.exercises.map((exercise) => exercise.exerciseId)).toEqual([
        'ex_squat',
        'ex_bench',
      ]);
      for (const exercise of session.exercises) {
        expect(exercise.sessionId).toBe(session.id);
        expect(exercise.sets.map((set) => set.setNumber)).toEqual([1, 2, 3]);
        expect(exercise.sets.every((set) => set.sessionExerciseId === exercise.id)).toBe(true);
      }
    }
    expect(list[0]?.exercises[0]?.sets[0]).toEqual({
      id: 'st_19_1_1',
      sessionExerciseId: 'sx_19_1',
      setNumber: 1,
      weightKg: 80,
      reps: 6,
      rir: 2,
      isWarmup: true,
      completedAt: '2026-10-20T10:11:00.000Z',
    });
    sqlite.close();
  });

  it('hydrates a session with no exercises as an empty exercise list', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedHistory(db, 4, ['se_02']);

    const list = await createSessionRepository(db).listSessionsStartedBetween(
      '2026-10-01T00:00:00.000Z',
      '2026-11-01T00:00:00.000Z',
    );

    const empty = list.find((session) => session.id === 'se_02');
    expect(empty).toEqual({
      id: 'se_02',
      name: null,
      startedAt: '2026-10-03T10:00:00.000Z',
      finishedAt: '2026-10-03T11:00:00.000Z',
      notes: null,
      routineId: null,
      targetOverrides: {},
      exercises: [],
    });
    expect(list.filter((session) => session.id !== 'se_02')).toHaveLength(3);
    for (const session of list.filter((item) => item.id !== 'se_02')) {
      expect(session.exercises).toHaveLength(2);
    }
    sqlite.close();
  });

  it('returns exactly what the per-session hydration returned', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedHistory(db, 20, ['se_00', 'se_07', 'se_19']);
    const repository = createSessionRepository(db);

    for (const limit of [20, 5, 1, 50]) {
      expect(await repository.listRecentSessions(limit)).toEqual(
        await legacyListRecentSessions(db, limit),
      );
    }
    sqlite.close();
  });

  it('reads the history in four queries whatever the limit: sessions, exercises, sets, timed sets', async () => {
    const trace = captureStatements();
    const { db, sqlite } = await createTestDatabase({ onStatement: trace.onStatement });
    await seedHistory(db, 20);
    const repository = createSessionRepository(db);

    for (const limit of [20, 5]) {
      trace.reset();
      await repository.listRecentSessions(limit);
      expect(trace.statements).toHaveLength(4);
      expect(trace.reads()).toHaveLength(4);
    }
    sqlite.close();
  });

  it('issues a single query when there is no history', async () => {
    const trace = captureStatements();
    const { db, sqlite } = await createTestDatabase({ onStatement: trace.onStatement });
    trace.reset();

    await expect(createSessionRepository(db).listRecentSessions(20)).resolves.toEqual([]);

    expect(trace.statements).toHaveLength(1);
    sqlite.close();
  });

  it('reads sets through the session_exercise index, filtered by the hydrated ids', async () => {
    const trace = captureStatements();
    const { db, sqlite } = await createTestDatabase({ onStatement: trace.onStatement });
    await seedHistory(db, 20);
    trace.reset();

    await createSessionRepository(db).listRecentSessions(20);

    // The list query itself probes `sets` in an EXISTS; only the hydration read is checked here.
    const setQueries = trace
      .reads()
      .filter(
        (statement) => /from\s+"sets"/i.test(statement) && !/from\s+"sessions"/i.test(statement),
      );
    expect(setQueries.length).toBeGreaterThan(0);
    for (const statement of setQueries) {
      expect(statement).toMatch(/where\s+"sets"\."session_exercise_id"\s+in\s*\(/i);
      const plan = sqlite.prepare(`EXPLAIN QUERY PLAN ${statement}`).all() as { detail: string }[];
      const details = plan.map((step) => step.detail);
      expect(details.some((detail) => detail.includes('sets_session_exercise_idx'))).toBe(true);
      expect(details.some((detail) => /^SCAN sets\b(?!.*INDEX)/.test(detail))).toBe(false);
    }
    sqlite.close();
  });
});

describe('single-session hydration keeps its shape', () => {
  it('getActiveSession returns the active session hydrated like before', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedHistory(db, 3);
    await db.update(sessions).set({ finishedAt: null }).where(eq(sessions.id, 'se_01'));

    const active = await createSessionRepository(db).getActiveSession();

    const [row] = await db.select().from(sessions).where(eq(sessions.id, 'se_01'));
    if (!row) throw new Error('missing session');
    expect(active).toEqual(await legacyHydrate(db, row));
    expect(active?.exercises).toHaveLength(2);
    expect(active?.exercises[1]?.sets.map((set) => set.setNumber)).toEqual([1, 2, 3]);
    sqlite.close();
  });

  it('getActiveSession hydrates an active session with no exercises', async () => {
    const { db, sqlite } = await createTestDatabase();
    const repository = createSessionRepository(db);
    const started = await repository.startSession();

    const active = await repository.getActiveSession();

    expect(active).toEqual({ ...started, exercises: [] });
    expect(active?.finishedAt).toBeNull();
    sqlite.close();
  });

  it('completeSession returns the closed session hydrated like before', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedHistory(db, 3);
    await db.update(sessions).set({ finishedAt: null }).where(eq(sessions.id, 'se_02'));

    const closed = await createSessionRepository(db).completeSession('se_02');

    const [row] = await db.select().from(sessions).where(eq(sessions.id, 'se_02'));
    if (!row) throw new Error('missing session');
    expect(closed).toEqual(await legacyHydrate(db, row));
    expect(closed.finishedAt).not.toBeNull();
    sqlite.close();
  });
});
