import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { seedExercises } from '@/data/seed/exercises';
import { createTestDatabase } from './test-db';

const T0 = Date.parse('2026-11-06T08:00:00.000Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

async function withRepos() {
  const { db, sqlite } = await createTestDatabase();
  await seedExercises(db);
  const exercise = createExerciseRepository(db);
  const [press] = await exercise.searchByQuery('Press banca');
  if (!press) throw new Error('seed missing Press banca');
  return { sqlite, session: createSessionRepository(db), press };
}

type Repos = Awaited<ReturnType<typeof withRepos>>;

/** Starts a session at `minute` past T0 and logs one set. */
async function sessionWith(repos: Repos, minute: number, weightKg: number, reps = 5) {
  jest.setSystemTime(T0 + minute * MINUTE);
  const created = await repos.session.startSession();
  const sessionExercise = await repos.session.addExerciseToSession(created.id, repos.press.id);
  const set = await repos.session.logSet({ sessionExerciseId: sessionExercise.id, weightKg, reps });
  return { id: created.id, set };
}

beforeEach(() => {
  jest.useFakeTimers({ now: T0 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('listFinishedSessions (S1)', () => {
  it('returns only finished sessions, newest first, hydrated', async () => {
    const repos = await withRepos();
    const a = await sessionWith(repos, 0, 100);
    await repos.session.completeSession(a.id);
    const b = await sessionWith(repos, 10, 110);
    await repos.session.completeSession(b.id);
    await sessionWith(repos, 20, 120);

    const finished = await repos.session.listFinishedSessions(5);

    expect(finished.map((row) => row.finishedAt !== null)).toEqual([true, true]);
    expect(finished.map((row) => row.id)).toEqual([b.id, a.id]);
    expect(finished[0]?.exercises[0]?.sets[0]?.weightKg).toBe(110);
  });

  it('honours the limit and returns an empty list when nothing has finished', async () => {
    const repos = await withRepos();
    for (let minute = 0; minute < 3; minute += 1) {
      const created = await sessionWith(repos, minute, 100 + minute);
      await repos.session.completeSession(created.id);
    }
    await sessionWith(repos, 10, 200);

    expect(await repos.session.listFinishedSessions(2)).toHaveLength(2);
    expect(await repos.session.listFinishedSessions(0)).toEqual([]);
  });
});

describe('empty sessions never crowd out real ones (S3)', () => {
  /** Starts a session at `minute` past T0 and finishes it without logging a set. */
  async function emptyFinished(repos: Repos, minute: number) {
    jest.setSystemTime(T0 + minute * MINUTE);
    const created = await repos.session.startSession();
    await repos.session.addExerciseToSession(created.id, repos.press.id);
    await repos.session.completeSession(created.id);
    return created.id;
  }

  it('listFinishedSessions(5) still returns the real session after five newer empty ones', async () => {
    const repos = await withRepos();
    const real = await sessionWith(repos, 0, 100);
    await repos.session.completeSession(real.id);
    for (let minute = 10; minute < 15; minute += 1) {
      await emptyFinished(repos, minute);
    }

    const finished = await repos.session.listFinishedSessions(5);

    expect(finished.map((row) => row.id)).toEqual([real.id]);
    expect(finished[0]?.exercises[0]?.sets[0]?.weightKg).toBe(100);
  });

  it('listRecentSessions(5) still returns the real session after five newer empty ones', async () => {
    const repos = await withRepos();
    const real = await sessionWith(repos, 0, 100);
    await repos.session.completeSession(real.id);
    for (let minute = 10; minute < 15; minute += 1) {
      await emptyFinished(repos, minute);
    }

    const recent = await repos.session.listRecentSessions(5);

    expect(recent.map((row) => row.id)).toEqual([real.id]);
  });

  it('counts a set in any exercise of the session and ignores sets of other sessions', async () => {
    const repos = await withRepos();
    jest.setSystemTime(T0);
    const first = await repos.session.startSession();
    const emptyExercise = await repos.session.addExerciseToSession(first.id, repos.press.id);
    const loggedExercise = await repos.session.addExerciseToSession(first.id, repos.press.id);
    await repos.session.logSet({ sessionExerciseId: loggedExercise.id, weightKg: 90, reps: 5 });
    expect(emptyExercise.id).not.toBe(loggedExercise.id);
    await repos.session.completeSession(first.id);
    const empty = await emptyFinished(repos, 10);

    const ids = (await repos.session.listFinishedSessions(5)).map((row) => row.id);

    expect(ids).toEqual([first.id]);
    expect(ids).not.toContain(empty);
  });
});

describe('rollback never masks the original error (S4)', () => {
  it('reports the cause when SQLite already rolled back by itself', async () => {
    const repos = await withRepos();
    const aborted = await sessionWith(repos, 0, 100);
    // RAISE(ROLLBACK) ends the transaction immediately, so our own ROLLBACK fails.
    repos.sqlite.exec(
      `CREATE TRIGGER abort_rollback BEFORE DELETE ON sets BEGIN SELECT RAISE(ROLLBACK, 'original cause'); END;`,
    );

    await expect(repos.session.deleteSession(aborted.id)).rejects.toThrow(/original cause/);
    expect(repos.sqlite.inTransaction).toBe(false);
  });

  it('still rolls back and reports the cause when only the statement fails', async () => {
    const repos = await withRepos();
    const aborted = await sessionWith(repos, 0, 100);
    repos.sqlite.exec(
      `CREATE TRIGGER abort_statement BEFORE DELETE ON sets BEGIN SELECT RAISE(ABORT, 'statement cause'); END;`,
    );

    await expect(repos.session.deleteSession(aborted.id)).rejects.toThrow(/statement cause/);
    expect(repos.sqlite.inTransaction).toBe(false);
    expect(await repos.session.getById(aborted.id)).not.toBeNull();
  });

  it('reports a ROLLBACK that fails for any other reason, together with the cause', async () => {
    const repos = await withRepos();
    const aborted = await sessionWith(repos, 0, 100);
    repos.sqlite.exec(
      `CREATE TRIGGER abort_statement BEFORE DELETE ON sets BEGIN SELECT RAISE(ABORT, 'statement cause'); END;`,
    );
    // SQLite cannot be made to fail a ROLLBACK on demand, so the driver refuses it.
    const prepare = repos.sqlite.prepare.bind(repos.sqlite);
    repos.sqlite.prepare = ((source: string) => {
      if (source === 'ROLLBACK') throw new Error('disk I/O error');
      return prepare(source);
    }) as typeof repos.sqlite.prepare;

    const failure = repos.session.deleteSession(aborted.id);

    await expect(failure).rejects.toThrow(/disk I\/O error/);
    await expect(failure).rejects.toThrow(/statement cause/);
    repos.sqlite.prepare = prepare;
    repos.sqlite.exec('ROLLBACK');
    repos.sqlite.close();
  });

  it('rolls back and reports the cause when COMMIT itself fails', async () => {
    const repos = await withRepos();
    const doomed = await sessionWith(repos, 0, 100);
    // A trigger never fires on COMMIT, but a deferred foreign key is only checked
    // there, and SQLite keeps the transaction open after refusing it.
    repos.sqlite.exec(
      `CREATE TRIGGER orphan_on_delete AFTER DELETE ON sessions BEGIN INSERT INTO session_exercises (id, session_id, exercise_id, position) VALUES ('orphan', 'missing_session', 'missing_exercise', 0); END;`,
    );
    repos.sqlite.pragma('defer_foreign_keys = ON');

    await expect(repos.session.deleteSession(doomed.id)).rejects.toThrow(
      /FOREIGN KEY constraint failed/,
    );

    expect(repos.sqlite.inTransaction).toBe(false);
    expect(await repos.session.getById(doomed.id)).not.toBeNull();
    expect(
      repos.sqlite.prepare(`SELECT id FROM session_exercises WHERE id = 'orphan'`).all(),
    ).toEqual([]);
    repos.sqlite.close();
  });
});

describe('closeAbandonedSessions opens no transaction when nothing is idle (S3)', () => {
  it('returns an empty report and starts no transaction', async () => {
    const seen: string[] = [];
    const { db, sqlite } = await createTestDatabase({ onStatement: (sql) => seen.push(sql) });
    await seedExercises(db);
    const [press] = await createExerciseRepository(db).searchByQuery('Press banca');
    if (!press) throw new Error('seed missing Press banca');
    const session = createSessionRepository(db);
    const created = await session.startSession();
    const sessionExercise = await session.addExerciseToSession(created.id, press.id);
    await session.logSet({ sessionExerciseId: sessionExercise.id, weightKg: 100, reps: 5 });
    jest.setSystemTime(T0 + 2 * HOUR);
    seen.length = 0;

    expect(await session.closeAbandonedSessions(12)).toEqual({ closed: [], discarded: [] });

    expect(seen.filter((sql) => /begin|commit|rollback/i.test(sql))).toEqual([]);
    expect(sqlite.inTransaction).toBe(false);
    sqlite.close();
  });

  it('still closes a session idle past the threshold and rebuilds its record', async () => {
    const repos = await withRepos();
    const abandoned = await sessionWith(repos, 0, 130, 2);
    jest.setSystemTime(T0 + 72 * HOUR);

    const report = await repos.session.closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [abandoned.id], discarded: [] });
    const [closed] = await repos.session.listFinishedSessions(1);
    expect(closed?.finishedAt).toBe(abandoned.set.completedAt);
  });
});

describe('every operation that writes in a transaction rolls back cleanly (S4)', () => {
  const TABLES = [
    'SELECT * FROM sessions ORDER BY id',
    'SELECT * FROM session_exercises ORDER BY id',
    'SELECT * FROM sets ORDER BY id',
    'SELECT * FROM personal_records ORDER BY id',
  ] as const;

  function dump(repos: Repos) {
    return TABLES.map((query) => repos.sqlite.prepare(query).all());
  }

  /**
   * One trigger per operation, on the statement that operation actually runs.
   * The SQL is literal so no identifier is ever interpolated.
   */
  const CASES = [
    {
      name: 'deleteSession',
      create: [
        `CREATE TRIGGER fail_delete_session BEFORE DELETE ON sessions BEGIN SELECT RAISE(ROLLBACK, 'cause'); END;`,
        `CREATE TRIGGER fail_delete_session BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'cause'); END;`,
      ],
      drop: 'DROP TRIGGER fail_delete_session;',
    },
    {
      name: 'repeatSession',
      create: [
        `CREATE TRIGGER fail_repeat_session BEFORE INSERT ON session_exercises BEGIN SELECT RAISE(ROLLBACK, 'cause'); END;`,
        `CREATE TRIGGER fail_repeat_session BEFORE INSERT ON session_exercises BEGIN SELECT RAISE(ABORT, 'cause'); END;`,
      ],
      drop: 'DROP TRIGGER fail_repeat_session;',
    },
    {
      name: 'closeAbandonedSessions',
      create: [
        `CREATE TRIGGER fail_close_abandoned BEFORE UPDATE ON sessions BEGIN SELECT RAISE(ROLLBACK, 'cause'); END;`,
        `CREATE TRIGGER fail_close_abandoned BEFORE UPDATE ON sessions BEGIN SELECT RAISE(ABORT, 'cause'); END;`,
      ],
      drop: 'DROP TRIGGER fail_close_abandoned;',
    },
  ] as const;

  for (const testCase of CASES) {
    for (const [index, trigger] of testCase.create.entries()) {
      const mode = index === 0 ? 'ROLLBACK' : 'ABORT';
      it(`${testCase.name} reports its own error and leaves every table intact (${mode})`, async () => {
        const repos = await withRepos();
        const source = await sessionWith(repos, 0, 100);
        await repos.session.completeSession(source.id);
        await sessionWith(repos, 60, 130, 2);
        jest.setSystemTime(T0 + 72 * HOUR);
        repos.sqlite.exec(trigger);
        const before = dump(repos);
        const run = () =>
          testCase.name === 'deleteSession'
            ? repos.session.deleteSession(source.id)
            : testCase.name === 'repeatSession'
              ? repos.session.repeatSession(source.id)
              : repos.session.closeAbandonedSessions(12);

        await expect(run()).rejects.toThrow(/cause/);

        expect(repos.sqlite.inTransaction).toBe(false);
        expect(dump(repos)).toEqual(before);

        repos.sqlite.exec(testCase.drop);
        await expect(run()).resolves.toBeDefined();
        repos.sqlite.close();
      });
    }
  }
});
