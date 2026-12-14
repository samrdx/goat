import { eq } from 'drizzle-orm';

import type { Database } from '@/data/db';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { exercises, sessionExercises, sessions, sets, timedSets } from '@/data/schema';
import { createTestDatabase } from './test-db';

const HOUR = 3_600_000;
const NOW = Date.parse('2026-11-02T12:00:00.000Z');

function iso(hoursAgo: number): string {
  return new Date(NOW - hoursAgo * HOUR).toISOString();
}

interface SeedOptions {
  id: string;
  startedAt: string;
  finishedAt?: string | null;
  /** Completed timestamps of the logged sets, oldest first. Empty logs nothing. */
  setTimes?: string[];
  /** Creates the session exercise row even when no set is logged. */
  withExercise?: boolean;
}

async function seedSession(db: Database, options: SeedOptions): Promise<void> {
  const { id, startedAt, finishedAt = null, setTimes = [], withExercise = true } = options;
  await db.insert(sessions).values({ id, startedAt, finishedAt, notes: null });

  if (!withExercise && setTimes.length === 0) {
    return;
  }

  const sessionExerciseId = `${id}_ex1`;
  await db.insert(sessionExercises).values({
    id: sessionExerciseId,
    sessionId: id,
    exerciseId: 'ex-bench',
    position: 0,
    notes: null,
  });

  if (setTimes.length > 0) {
    await db.insert(sets).values(
      setTimes.map((completedAt, index) => ({
        id: `${id}_set${index}`,
        sessionExerciseId,
        setNumber: index + 1,
        weightKg: 80,
        reps: 8,
        rir: null,
        isWarmup: false,
        completedAt,
      })),
    );
  }
}

async function seedExercise(db: Database): Promise<void> {
  await db.insert(exercises).values({
    id: 'ex-bench',
    name: 'Press banca',
    primaryMuscle: 'chest',
    equipment: 'barbell',
    isCustom: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  });
}

describe('closeAbandonedSessions', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('closes a session idle past the threshold at its last set, keeping every set', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercise(db);
    const lastSet = iso(13);
    await seedSession(db, {
      id: 'se-old',
      startedAt: iso(14),
      setTimes: [iso(13.5), lastSet],
    });

    const repository = createSessionRepository(db);
    const report = await repository.closeAbandonedSessions(12);

    expect(report).toEqual({ closed: ['se-old'], discarded: [] });
    const closedRows = await db.select().from(sessions).where(eq(sessions.id, 'se-old'));
    expect(closedRows).toHaveLength(1);
    expect(closedRows[0]?.finishedAt).toBe(lastSet);
    const kept = await db.select().from(sets);
    expect(kept).toHaveLength(2);
    sqlite.close();
  });

  it.each([
    ['the strength set is newer than the timed set', 13, 20, 13],
    ['the timed set is newer than the strength set', 20, 13, 13],
  ])(
    'closes a mixed strength and timed session at its newest activity when %s',
    async (_label, strengthHoursAgo, timedHoursAgo, closedHoursAgo) => {
      const { db, sqlite } = await createTestDatabase();
      await seedExercise(db);
      await seedSession(db, {
        id: 'se-mixed',
        startedAt: iso(24),
        setTimes: [iso(strengthHoursAgo)],
      });
      await db.insert(timedSets).values({
        id: 'se-mixed_timed',
        sessionExerciseId: 'se-mixed_ex1',
        setNumber: 1,
        durationSeconds: 600,
        rounds: null,
        blockName: null,
        completedAt: iso(timedHoursAgo),
      });

      const report = await createSessionRepository(db).closeAbandonedSessions(12);

      expect(report).toEqual({ closed: ['se-mixed'], discarded: [] });
      const [row] = await db.select().from(sessions).where(eq(sessions.id, 'se-mixed'));
      expect(row?.finishedAt).toBe(iso(closedHoursAgo));
      expect(await db.select().from(sets)).toHaveLength(1);
      expect(await db.select().from(timedSets)).toHaveLength(1);
      sqlite.close();
    },
  );

  it('leaves a session that logged a set recently alone', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercise(db);
    await seedSession(db, { id: 'se-live', startedAt: iso(20), setTimes: [iso(1)] });

    const report = await createSessionRepository(db).closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [], discarded: [] });
    const liveRows = await db.select().from(sessions).where(eq(sessions.id, 'se-live'));
    expect(liveRows).toHaveLength(1);
    expect(liveRows[0]?.finishedAt).toBeNull();
    sqlite.close();
  });

  it('discards a session that never logged a set, without leaving an empty history entry', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercise(db);
    await seedSession(db, { id: 'se-empty', startedAt: iso(14) });

    const report = await createSessionRepository(db).closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [], discarded: ['se-empty'] });
    expect(await db.select().from(sessions)).toHaveLength(0);
    expect(await db.select().from(sessionExercises)).toHaveLength(0);
    sqlite.close();
  });

  it('discards a session with an exercise but no set', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercise(db);
    await seedSession(db, { id: 'se-no-sets', startedAt: iso(30), withExercise: true });

    const report = await createSessionRepository(db).closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [], discarded: ['se-no-sets'] });
    expect(await db.select().from(sessions)).toHaveLength(0);
    sqlite.close();
  });

  it('does not touch a session that was already closed', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercise(db);
    await seedSession(db, {
      id: 'se-closed',
      startedAt: iso(40),
      finishedAt: iso(30),
      setTimes: [iso(31)],
    });

    const report = await createSessionRepository(db).closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [], discarded: [] });
    const closedRows = await db.select().from(sessions).where(eq(sessions.id, 'se-closed'));
    expect(closedRows).toHaveLength(1);
    expect(closedRows[0]?.finishedAt).toBe(iso(30));
    sqlite.close();
  });

  it('does nothing when there is no open session', async () => {
    const { db, sqlite } = await createTestDatabase();

    await expect(createSessionRepository(db).closeAbandonedSessions(12)).resolves.toEqual({
      closed: [],
      discarded: [],
    });
    sqlite.close();
  });

  it('never returns the abandoned session as active afterwards', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercise(db);
    await seedSession(db, { id: 'se-ghost', startedAt: iso(96), setTimes: [iso(95)] });

    const repository = createSessionRepository(db);
    expect(await repository.getActiveSession()).not.toBeNull();
    await repository.closeAbandonedSessions(12);
    await expect(repository.getActiveSession()).resolves.toBeNull();
    sqlite.close();
  });
});
