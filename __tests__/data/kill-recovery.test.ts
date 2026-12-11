import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { migrate } from '@/data/db';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import * as schema from '@/data/schema';
import { seedExercises } from '@/data/seed/exercises';

/**
 * Simulates a real app kill: the process dies, the SQLite handle closes, and a
 * brand-new handle opens the same file. Anything held only in memory is gone.
 */
describe('kill recovery', () => {
  let directory: string;
  let file: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'goat-kill-'));
    file = join(directory, 'goat.db');
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  async function open() {
    const sqlite = new Database(file);
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');
    const db = drizzle(sqlite, { schema });
    await migrate(db);
    return { db, sqlite };
  }

  it('keeps an active session and its sets after the process dies', async () => {
    const first = await open();
    await seedExercises(first.db);
    const exercises = createExerciseRepository(first.db);
    const sessions = createSessionRepository(first.db);

    const [press] = await exercises.searchByQuery('Press banca');
    if (!press) throw new Error('seed missing');

    const session = await sessions.startSession();
    const sessionExercise = await sessions.addExerciseToSession(session.id, press.id);
    await sessions.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });
    await sessions.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });

    first.sqlite.close(); // the app is killed here

    const second = await open();
    const recovered = await createSessionRepository(second.db).getActiveSession();

    expect(recovered?.id).toBe(session.id);
    expect(recovered?.exercises).toHaveLength(1);
    expect(recovered?.exercises[0]?.sets).toHaveLength(2);
    expect(recovered?.exercises[0]?.sets.map((set) => set.setNumber)).toEqual([1, 2]);
    expect(recovered?.finishedAt).toBeNull();
    second.sqlite.close();
  });

  it('does not resurrect a session that was closed before the kill', async () => {
    const first = await open();
    await seedExercises(first.db);
    const sessions = createSessionRepository(first.db);
    const [press] = await createExerciseRepository(first.db).searchByQuery('Press banca');
    if (!press) throw new Error('seed missing');
    const session = await sessions.startSession();
    const sessionExercise = await sessions.addExerciseToSession(session.id, press.id);
    await sessions.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });
    await sessions.completeSession(session.id);
    first.sqlite.close();

    const second = await open();
    expect(await createSessionRepository(second.db).getActiveSession()).toBeNull();
    expect(await createSessionRepository(second.db).listRecentSessions(5)).toHaveLength(1);
    second.sqlite.close();
  });
});
