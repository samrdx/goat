import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { seedExercises } from '@/data/seed/exercises';
import type { PersonalRecord } from '@/domain/types';
import { createTestDatabase } from './test-db';

const T0 = Date.parse('2026-11-05T08:00:00.000Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

async function withRepos() {
  const { db, sqlite } = await createTestDatabase();
  await seedExercises(db);
  const exercise = createExerciseRepository(db);
  const [press] = await exercise.searchByQuery('Press banca');
  const [squat] = await exercise.searchByQuery('Sentadilla');
  if (!press || !squat) throw new Error('seed missing Press banca or Sentadilla');
  return {
    sqlite,
    session: createSessionRepository(db),
    pr: createPrRepository(db),
    press,
    squat,
  };
}

type Repos = Awaited<ReturnType<typeof withRepos>>;

interface LoggedSet {
  weightKg: number;
  reps: number;
  isWarmup?: boolean;
}

/** Starts a session at `minute` past T0 and logs the sets for one exercise, one minute apart. */
async function sessionWith(repos: Repos, minute: number, exerciseId: string, logged: LoggedSet[]) {
  jest.setSystemTime(T0 + minute * MINUTE);
  const created = await repos.session.startSession();
  const sessionExercise = await repos.session.addExerciseToSession(created.id, exerciseId);
  const sets = [];
  for (const [index, input] of logged.entries()) {
    jest.setSystemTime(T0 + (minute + index) * MINUTE);
    sets.push(await repos.session.logSet({ sessionExerciseId: sessionExercise.id, ...input }));
  }
  return { id: created.id, sets };
}

function byKind(records: PersonalRecord[]): Record<string, PersonalRecord> {
  return Object.fromEntries(records.map((record) => [record.kind, record]));
}

beforeEach(() => {
  jest.useFakeTimers({ now: T0 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('countOpenSessions (S6)', () => {
  it('is zero when no session exists', async () => {
    const repos = await withRepos();

    await expect(repos.session.countOpenSessions()).resolves.toBe(0);
    repos.sqlite.close();
  });

  it('counts every open session', async () => {
    const repos = await withRepos();
    await repos.session.startSession();
    await repos.session.startSession();
    await repos.session.startSession();

    await expect(repos.session.countOpenSessions()).resolves.toBe(3);
    repos.sqlite.close();
  });

  it('does not count finished sessions', async () => {
    const repos = await withRepos();
    const finished = await repos.session.startSession();
    await repos.session.completeSession(finished.id);
    await repos.session.startSession();

    await expect(repos.session.countOpenSessions()).resolves.toBe(1);
    repos.sqlite.close();
  });

  it('counts past 100 exactly', async () => {
    const repos = await withRepos();
    for (let index = 0; index < 130; index += 1) {
      await repos.session.startSession();
    }
    const finished = await repos.session.startSession();
    await repos.session.completeSession(finished.id);

    await expect(repos.session.countOpenSessions()).resolves.toBe(130);
    repos.sqlite.close();
  });
});

describe('closeAbandonedSessions rebuilds records (S7)', () => {
  it('makes a heavier abandoned set the record, dated when it was lifted', async () => {
    const repos = await withRepos();
    const light = await sessionWith(repos, 0, repos.press.id, [{ weightKg: 100, reps: 5 }]);
    await repos.session.completeSession(light.id);
    await repos.pr.recomputeForSession(light.id);
    const abandoned = await sessionWith(repos, 60, repos.press.id, [
      { weightKg: 110, reps: 3 },
      { weightKg: 130, reps: 2 },
    ]);
    const [, heaviest] = abandoned.sets;
    expect(byKind(await repos.pr.listByExercise(repos.press.id)).max_weight?.value).toBe(100);

    jest.setSystemTime(T0 + 72 * HOUR);
    const report = await repos.session.closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [abandoned.id], discarded: [] });
    const records = byKind(await repos.pr.listByExercise(repos.press.id));
    expect(records.max_weight).toMatchObject({
      value: 130,
      setId: heaviest?.id,
      achievedAt: heaviest?.completedAt,
    });
    expect(records.best_1rm_estimate?.setId).toBe(heaviest?.id);
    repos.sqlite.close();
  });

  it('writes records for the exercises of every session it closes', async () => {
    const repos = await withRepos();
    const bench = await sessionWith(repos, 0, repos.press.id, [{ weightKg: 90, reps: 5 }]);
    const squat = await sessionWith(repos, 10, repos.squat.id, [{ weightKg: 140, reps: 5 }]);

    jest.setSystemTime(T0 + 72 * HOUR);
    const report = await repos.session.closeAbandonedSessions(12);

    expect([...report.closed].sort()).toEqual([bench.id, squat.id].sort());
    expect(byKind(await repos.pr.listByExercise(repos.press.id)).max_weight?.value).toBe(90);
    expect(byKind(await repos.pr.listByExercise(repos.squat.id)).max_weight?.value).toBe(140);
    repos.sqlite.close();
  });

  it('writes no record for a session with only warmups', async () => {
    const repos = await withRepos();
    await sessionWith(repos, 0, repos.press.id, [{ weightKg: 40, reps: 10, isWarmup: true }]);

    jest.setSystemTime(T0 + 72 * HOUR);
    const report = await repos.session.closeAbandonedSessions(12);

    expect(report.closed).toHaveLength(1);
    await expect(repos.pr.listByExercise(repos.press.id)).resolves.toEqual([]);
    repos.sqlite.close();
  });

  it('writes nothing for a session that is still recent', async () => {
    const repos = await withRepos();
    await sessionWith(repos, 0, repos.press.id, [{ weightKg: 100, reps: 5 }]);

    jest.setSystemTime(T0 + 2 * HOUR);
    const report = await repos.session.closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [], discarded: [] });
    await expect(repos.pr.listByExercise(repos.press.id)).resolves.toEqual([]);
    repos.sqlite.close();
  });

  it('leaves the records alone when it only discards an empty session', async () => {
    const repos = await withRepos();
    const done = await sessionWith(repos, 0, repos.press.id, [{ weightKg: 100, reps: 5 }]);
    await repos.session.completeSession(done.id);
    await repos.pr.recomputeForSession(done.id);
    const before = await repos.pr.listByExercise(repos.press.id);
    jest.setSystemTime(T0 + 60 * MINUTE);
    const empty = await repos.session.startSession();

    jest.setSystemTime(T0 + 72 * HOUR);
    const report = await repos.session.closeAbandonedSessions(12);

    expect(report).toEqual({ closed: [], discarded: [empty.id] });
    expect(await repos.pr.listByExercise(repos.press.id)).toEqual(before);
    repos.sqlite.close();
  });
});

describe('closeAbandonedSessions record rebuild, independent verify probes (S7)', () => {
  const DUMP_QUERIES = [
    'SELECT * FROM sessions ORDER BY id',
    'SELECT * FROM session_exercises ORDER BY id',
    'SELECT * FROM sets ORDER BY id',
    'SELECT * FROM personal_records ORDER BY id',
  ] as const;

  function dump(repos: Repos) {
    return DUMP_QUERIES.map((query) => repos.sqlite.prepare(query).all());
  }

  it('rolls everything back when the rebuild fails, and succeeds once the cause is gone', async () => {
    const repos = await withRepos();
    const finished = await sessionWith(repos, 0, repos.press.id, [{ weightKg: 100, reps: 5 }]);
    await repos.session.completeSession(finished.id);
    await repos.pr.recomputeForSession(finished.id);
    await sessionWith(repos, 60, repos.press.id, [{ weightKg: 130, reps: 2 }]);
    jest.setSystemTime(T0 + 120 * MINUTE);
    await repos.session.startSession();
    repos.sqlite.exec(
      `CREATE TRIGGER boom BEFORE UPDATE ON personal_records BEGIN SELECT RAISE(ABORT, 'boom'); END;`,
    );
    jest.setSystemTime(T0 + 72 * HOUR);
    const before = dump(repos);

    await expect(repos.session.closeAbandonedSessions(12)).rejects.toThrow(/boom/);

    expect(repos.sqlite.inTransaction).toBe(false);
    expect(dump(repos)).toEqual(before);

    repos.sqlite.exec('DROP TRIGGER boom;');
    const report = await repos.session.closeAbandonedSessions(12);
    expect(report.closed).toHaveLength(1);
    expect(report.discarded).toHaveLength(1);
    repos.sqlite.close();
  });

  it('leaves untouched the records the closed session does not beat and those of other exercises', async () => {
    const repos = await withRepos();
    const squat = await sessionWith(repos, 0, repos.squat.id, [{ weightKg: 140, reps: 5 }]);
    await repos.session.completeSession(squat.id);
    await repos.pr.recomputeForSession(squat.id);
    const press = await sessionWith(repos, 30, repos.press.id, [{ weightKg: 100, reps: 5 }]);
    await repos.session.completeSession(press.id);
    await repos.pr.recomputeForSession(press.id);
    await sessionWith(repos, 60, repos.press.id, [{ weightKg: 90, reps: 5 }]);
    const squatBefore = await repos.pr.listByExercise(repos.squat.id);
    const pressBefore = await repos.pr.listByExercise(repos.press.id);
    jest.setSystemTime(T0 + 72 * HOUR);

    await repos.session.closeAbandonedSessions(12);

    expect(await repos.pr.listByExercise(repos.squat.id)).toEqual(squatBefore);
    expect(await repos.pr.listByExercise(repos.press.id)).toEqual(pressBefore);
    repos.sqlite.close();
  });

  it('ignores a heavier set of a recent open session of the same exercise', async () => {
    const repos = await withRepos();
    await sessionWith(repos, 0, repos.press.id, [{ weightKg: 110, reps: 5 }]);
    jest.setSystemTime(T0 + 72 * HOUR);
    const recent = await repos.session.startSession();
    const recentExercise = await repos.session.addExerciseToSession(recent.id, repos.press.id);
    await repos.session.logSet({ sessionExerciseId: recentExercise.id, weightKg: 200, reps: 1 });

    await repos.session.closeAbandonedSessions(12);

    expect(byKind(await repos.pr.listByExercise(repos.press.id)).max_weight?.value).toBe(110);
    repos.sqlite.close();
  });

  it('lists nothing for a zero limit', async () => {
    const repos = await withRepos();

    expect(await repos.session.listOpenSessions(0)).toEqual([]);
    repos.sqlite.close();
  });
});
