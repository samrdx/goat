import Database from 'better-sqlite3';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { migrate } from '@/data/db';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import * as schema from '@/data/schema';
import { sessionExercises } from '@/data/schema';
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

    expect(SEED_EXERCISES.length).toBeGreaterThan(60);
    expect(inserted).toBe(SEED_EXERCISES.length);
    sqlite.close();
  });

  it('is idempotent: running it twice keeps every row', async () => {
    const { db, sqlite } = await createTestDatabase();
    await seedExercises(db);
    expect(await seedExercises(db)).toBe(0);

    const repo = createExerciseRepository(db);
    expect(await repo.listAll()).toHaveLength(SEED_EXERCISES.length);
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

  it('starts a second session while one is open, keeping the first open', async () => {
    const { session, sqlite } = await withRepos();
    const first = await session.startSession();
    const second = await session.startSession();

    expect(second.id).not.toBe(first.id);
    expect((await session.getById(first.id))?.finishedAt).toBeNull();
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
    const { exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);
    const created = await session.startSession();
    const link = await session.addExerciseToSession(created.id, press.id);
    await session.logSet({ sessionExerciseId: link.id, weightKg: 100, reps: 5 });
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

describe('repeat session', () => {
  it('clones the source exercises in order and copies no sets', async () => {
    const { db, exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);
    const [row] = await exercise.searchByQuery('Remo con barra');
    if (!row) throw new Error('seed missing Remo con barra');

    const source = await session.startSession();
    const first = await session.addExerciseToSession(source.id, press.id);
    await session.addExerciseToSession(source.id, row.id);
    await db
      .update(sessionExercises)
      .set({ notes: 'última serie al fallo' })
      .where(eq(sessionExercises.id, first.id));
    await session.logSet({ sessionExerciseId: first.id, weightKg: 100, reps: 5 });
    await session.completeSession(source.id);

    const repeated = await session.repeatSession(source.id);

    expect(repeated.id).not.toBe(source.id);
    expect(repeated.finishedAt).toBeNull();
    expect(repeated.exercises.map((exerciseRow) => exerciseRow.exerciseId)).toEqual([
      press.id,
      row.id,
    ]);
    expect(repeated.exercises.map((exerciseRow) => exerciseRow.position)).toEqual([1, 2]);
    expect(repeated.exercises.map((exerciseRow) => exerciseRow.notes)).toEqual([
      'última serie al fallo',
      null,
    ]);
    expect(repeated.exercises.every((exerciseRow) => exerciseRow.sets.length === 0)).toBe(true);
    expect((await session.getActiveSession())?.id).toBe(repeated.id);
    sqlite.close();
  });

  it('repeats while another session is open and leaves that session untouched', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);

    const source = await session.startSession();
    const sourceExercise = await session.addExerciseToSession(source.id, press.id);
    await session.logSet({ sessionExerciseId: sourceExercise.id, weightKg: 80, reps: 8 });
    await session.completeSession(source.id);

    const active = await session.startSession();
    const activeExercise = await session.addExerciseToSession(active.id, press.id);
    const activeSet = await session.logSet({
      sessionExerciseId: activeExercise.id,
      weightKg: 100,
      reps: 5,
    });

    const repeated = await session.repeatSession(source.id);

    expect(repeated.id).not.toBe(active.id);
    const stillOpen = await session.getById(active.id);
    expect(stillOpen?.finishedAt).toBeNull();
    expect(stillOpen?.exercises.map((exerciseRow) => exerciseRow.id)).toEqual([activeExercise.id]);
    expect(stillOpen?.exercises[0]?.sets).toEqual([activeSet]);
    // The repeated session is open and has no sets yet, so it is not listed.
    expect(await session.listRecentSessions(10)).toHaveLength(2);
    sqlite.close();
  });

  it('refuses an unknown source id and starts nothing', async () => {
    const { session, sqlite } = await withRepos();

    await expect(session.repeatSession('se_missing')).rejects.toThrow(/unknown/i);

    expect(await session.getActiveSession()).toBeNull();
    expect(await session.listRecentSessions(10)).toEqual([]);
    sqlite.close();
  });

  it('refuses an open session as a template', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);
    const open = await session.startSession();
    await session.addExerciseToSession(open.id, press.id);

    await expect(session.repeatSession(open.id)).rejects.toThrow(/open/i);

    expect((await session.getActiveSession())?.id).toBe(open.id);
    expect(await session.listOpenSessions(10)).toHaveLength(1);
    expect(await session.listRecentSessions(10)).toEqual([]);
    sqlite.close();
  });
});

describe('update set', () => {
  async function loggedSet() {
    const { exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);
    const created = await session.startSession();
    const sessionExercise = await session.addExerciseToSession(created.id, press.id);
    const set = await session.logSet({
      sessionExerciseId: sessionExercise.id,
      weightKg: 100,
      reps: 5,
    });
    return { session, sqlite, created, set };
  }

  it('changes weight, reps and warmup while keeping set number and completion time', async () => {
    const { session, sqlite, set } = await loggedSet();

    const updated = await session.updateSet(set.id, {
      weightKg: 102.5,
      reps: 6,
      isWarmup: true,
    });

    expect(updated.id).toBe(set.id);
    expect(updated.weightKg).toBe(102.5);
    expect(updated.reps).toBe(6);
    expect(updated.isWarmup).toBe(true);
    expect(updated.setNumber).toBe(set.setNumber);
    expect(updated.completedAt).toBe(set.completedAt);

    const active = await session.getActiveSession();
    expect(active?.exercises[0]?.sets).toEqual([updated]);
    sqlite.close();
  });

  it('updates only the fields present in the patch', async () => {
    const { session, sqlite, set } = await loggedSet();

    const updated = await session.updateSet(set.id, { reps: 8 });

    expect(updated.reps).toBe(8);
    expect(updated.weightKg).toBe(set.weightKg);
    expect(updated.isWarmup).toBe(set.isWarmup);
    expect(updated.rir).toBe(set.rir);
    expect(updated.completedAt).toBe(set.completedAt);
    sqlite.close();
  });

  it('refuses a set from a finished session and leaves the row unchanged', async () => {
    const { session, sqlite, created, set } = await loggedSet();
    await session.completeSession(created.id);

    await expect(session.updateSet(set.id, { weightKg: 200 })).rejects.toThrow(/open session/i);

    const [finished] = await session.listRecentSessions(1);
    expect(finished?.exercises[0]?.sets).toEqual([set]);
    sqlite.close();
  });

  it('refuses an unknown set id', async () => {
    const { session, sqlite } = await loggedSet();

    await expect(session.updateSet('st_missing', { reps: 3 })).rejects.toThrow(/unknown/i);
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
    await session.completeSession(created.id);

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
    await session.completeSession(first.id);
    await pr.recomputeForSession(first.id);

    const second = await session.startSession();
    const secondExercise = await session.addExerciseToSession(second.id, press.id);
    await session.logSet({ sessionExerciseId: secondExercise.id, weightKg: 60, reps: 5 });
    await session.completeSession(second.id);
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
    await session.completeSession(created.id);
    await pr.recomputeForSession(created.id);

    expect(await pr.listRecent(2)).toHaveLength(2);
    sqlite.close();
  });
});

describe('sessions.name column migration', () => {
  it('adds the column to a database created before it existed', async () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    // The sessions table exactly as it shipped before the name column.
    sqlite.exec(`
      CREATE TABLE sessions (
        id TEXT PRIMARY KEY NOT NULL,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        notes TEXT
      )
    `);
    const db = drizzle(sqlite, { schema });

    await migrate(db);

    const columns = sqlite.pragma('table_info(sessions)') as Array<{ name: string }>;
    expect(columns.map((column) => column.name)).toContain('name');
    sqlite.exec(
      `INSERT INTO sessions (id, started_at, name) VALUES ('s1', '2026-01-01T00:00:00.000Z', 'Día de pecho')`,
    );
    sqlite.close();
  });

  it('is idempotent: a second migrate does not fail on an already-migrated base', async () => {
    const { db, sqlite } = await createTestDatabase();

    await migrate(db);

    sqlite.close();
  });
});

describe('rename session', () => {
  it('persists the name and hydrates it back from every read', async () => {
    const { session, sqlite } = await withRepos();
    const created = await session.startSession();

    await session.renameSession(created.id, 'Día de pecho');

    expect((await session.getById(created.id))?.name).toBe('Día de pecho');
    expect((await session.getActiveSession())?.name).toBe('Día de pecho');
    sqlite.close();
  });

  it('keeps working sessions unnamed: the fallback label stays date-based', async () => {
    const { session, sqlite } = await withRepos();
    const created = await session.startSession();

    expect((await session.getById(created.id))?.name).toBeNull();
    sqlite.close();
  });

  it('clears the name when renamed to an empty or blank string', async () => {
    const { session, sqlite } = await withRepos();
    const created = await session.startSession();
    await session.renameSession(created.id, 'Día de pecho');

    await session.renameSession(created.id, '   ');

    expect((await session.getById(created.id))?.name).toBeNull();
    sqlite.close();
  });

  it('rejects an unknown session id', async () => {
    const { session, sqlite } = await withRepos();

    await expect(session.renameSession('nope', 'x')).rejects.toThrow();
    sqlite.close();
  });
});

describe('session exercise note', () => {
  it('pins a trimmed note to the session exercise', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);
    const created = await session.startSession();
    const added = await session.addExerciseToSession(created.id, press.id);

    await session.setSessionExerciseNote(added.id, '  Agarrar más ancho  ');

    const hydrated = await session.getById(created.id);
    expect(hydrated?.exercises[0]?.notes).toBe('Agarrar más ancho');
    sqlite.close();
  });

  it('clears the note when set to a blank string', async () => {
    const { exercise, session, sqlite } = await withRepos();
    const press = await pressBanca(exercise);
    const created = await session.startSession();
    const added = await session.addExerciseToSession(created.id, press.id);
    await session.setSessionExerciseNote(added.id, 'Agarrar más ancho');

    await session.setSessionExerciseNote(added.id, '   ');

    const hydrated = await session.getById(created.id);
    expect(hydrated?.exercises[0]?.notes).toBeNull();
    sqlite.close();
  });

  it('rejects an unknown session exercise id', async () => {
    const { session, sqlite } = await withRepos();

    await expect(session.setSessionExerciseNote('nope', 'x')).rejects.toThrow();
    sqlite.close();
  });
});
