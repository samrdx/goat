import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import { seedExercises } from '@/data/seed/exercises';
import type { PersonalRecord } from '@/domain/types';
import { createTestDatabase } from './test-db';

const T0 = Date.parse('2026-11-05T08:00:00.000Z');
const MINUTE = 60_000;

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

/** Starts a session at `minute` past T0 and logs `[weightKg, reps]` sets for one exercise. */
async function sessionWith(
  repos: Repos,
  minute: number,
  exerciseId: string,
  sets: [number, number][],
) {
  jest.setSystemTime(T0 + minute * MINUTE);
  const created = await repos.session.startSession();
  const sessionExercise = await repos.session.addExerciseToSession(created.id, exerciseId);
  const logged = [];
  for (const [weightKg, reps] of sets) {
    logged.push(
      await repos.session.logSet({ sessionExerciseId: sessionExercise.id, weightKg, reps }),
    );
  }
  return { id: created.id, sets: logged };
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

describe('several open sessions (S6)', () => {
  it('starts a new session even while another one is open', async () => {
    const repos = await withRepos();
    const first = await repos.session.startSession();
    jest.setSystemTime(T0 + MINUTE);
    const second = await repos.session.startSession();

    expect(second.id).not.toBe(first.id);
    expect(second.finishedAt).toBeNull();
    expect((await repos.session.getActiveSession())?.id).toBe(second.id);
    repos.sqlite.close();
  });

  it('corrects a set of an older open session', async () => {
    const repos = await withRepos();
    const older = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);
    await sessionWith(repos, 10, repos.squat.id, [[100, 5]]);
    const [set] = older.sets;
    if (!set) throw new Error('no set logged');

    const updated = await repos.session.updateSet(set.id, { weightKg: 82.5 });

    expect(updated.weightKg).toBe(82.5);
    expect((await repos.session.getById(older.id))?.exercises[0]?.sets).toEqual([updated]);
    repos.sqlite.close();
  });
});

describe('getById (S2)', () => {
  it('returns the requested session hydrated, not the newest open one', async () => {
    const repos = await withRepos();
    const older = await sessionWith(repos, 0, repos.press.id, [
      [80, 8],
      [85, 6],
    ]);
    await sessionWith(repos, 10, repos.squat.id, [[100, 5]]);

    const found = await repos.session.getById(older.id);

    expect(found?.id).toBe(older.id);
    expect(found?.finishedAt).toBeNull();
    expect(found?.exercises.map((row) => row.exerciseId)).toEqual([repos.press.id]);
    expect(found?.exercises[0]?.sets).toEqual(older.sets);
    repos.sqlite.close();
  });

  it('returns a finished session as well', async () => {
    const repos = await withRepos();
    const done = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);
    await repos.session.completeSession(done.id);

    expect((await repos.session.getById(done.id))?.finishedAt).not.toBeNull();
    repos.sqlite.close();
  });

  it('returns null for an unknown id', async () => {
    const repos = await withRepos();
    await sessionWith(repos, 0, repos.press.id, [[80, 8]]);

    expect(await repos.session.getById('se_missing')).toBeNull();
    repos.sqlite.close();
  });
});

describe('listOpenSessions (S3)', () => {
  it('lists only open sessions, newest first, hydrated', async () => {
    const repos = await withRepos();
    const a = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);
    const b = await sessionWith(repos, 10, repos.squat.id, [[100, 5]]);
    const finished = await sessionWith(repos, 20, repos.press.id, [[90, 3]]);
    await repos.session.completeSession(finished.id);
    const c = await sessionWith(repos, 30, repos.press.id, []);

    const open = await repos.session.listOpenSessions(5);

    expect(open.map((row) => row.id)).toEqual([c.id, b.id, a.id]);
    expect(open.every((row) => row.finishedAt === null)).toBe(true);
    expect(open[1]?.exercises[0]?.sets).toEqual(b.sets);
    repos.sqlite.close();
  });

  it('returns at most `limit` sessions, keeping the newest', async () => {
    const repos = await withRepos();
    const ids = [];
    for (let minute = 0; minute < 7; minute += 1) {
      ids.push((await sessionWith(repos, minute, repos.press.id, [])).id);
    }

    const open = await repos.session.listOpenSessions(5);

    expect(open.map((row) => row.id)).toEqual(ids.reverse().slice(0, 5));
    repos.sqlite.close();
  });

  it('returns an empty list when nothing is open', async () => {
    const repos = await withRepos();
    const done = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);
    await repos.session.completeSession(done.id);

    expect(await repos.session.listOpenSessions(5)).toEqual([]);
    repos.sqlite.close();
  });
});

describe('deleteSession (S4, S5)', () => {
  it('removes the session, its exercises and its sets, and nothing else', async () => {
    const repos = await withRepos();
    const kept = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);
    const doomed = await sessionWith(repos, 10, repos.press.id, [
      [70, 10],
      [75, 8],
    ]);

    expect(await repos.session.deleteSession(doomed.id)).toEqual({ deleted: true });

    expect(await repos.session.getById(doomed.id)).toBeNull();
    expect(repos.sqlite.prepare('SELECT count(*) AS n FROM session_exercises').get()).toEqual({
      n: 1,
    });
    expect(repos.sqlite.prepare('SELECT count(*) AS n FROM sets').get()).toEqual({ n: 1 });
    expect((await repos.session.getById(kept.id))?.exercises[0]?.sets).toEqual(kept.sets);
    repos.sqlite.close();
  });

  it('drops the record to the next best set, dated when that set was lifted', async () => {
    const repos = await withRepos();
    const light = await sessionWith(repos, 0, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(light.id);
    await repos.pr.recomputeForSession(light.id);
    const heavy = await sessionWith(repos, 60, repos.press.id, [[120, 3]]);
    await repos.session.completeSession(heavy.id);
    await repos.pr.recomputeForSession(heavy.id);
    expect(byKind(await repos.pr.listByExercise(repos.press.id)).max_weight?.value).toBe(120);

    jest.setSystemTime(T0 + 600 * MINUTE);
    await repos.session.deleteSession(heavy.id);

    const records = byKind(await repos.pr.listByExercise(repos.press.id));
    const [lightSet] = light.sets;
    expect(records.max_weight).toMatchObject({
      value: 100,
      setId: lightSet?.id,
      achievedAt: lightSet?.completedAt,
    });
    expect(records.best_1rm_estimate?.value).toBeCloseTo(100 * (1 + 5 / 30), 6);
    expect(records.best_1rm_estimate?.setId).toBe(lightSet?.id);
    expect(records.max_reps_at_weight).toMatchObject({ value: 5, setId: lightSet?.id });
    repos.sqlite.close();
  });

  it('removes the records of an exercise when no set is left to hold them', async () => {
    const repos = await withRepos();
    const only = await sessionWith(repos, 0, repos.squat.id, [[100, 5]]);
    await repos.session.completeSession(only.id);
    await repos.pr.recomputeForSession(only.id);

    await repos.session.deleteSession(only.id);

    expect(await repos.pr.listByExercise(repos.squat.id)).toEqual([]);
    repos.sqlite.close();
  });

  it('leaves untouched a record whose set survives, and records of other exercises', async () => {
    const repos = await withRepos();
    const best = await sessionWith(repos, 0, repos.press.id, [[120, 8]]);
    await repos.session.completeSession(best.id);
    await repos.pr.recomputeForSession(best.id);
    const squatOnly = await sessionWith(repos, 30, repos.squat.id, [[140, 3]]);
    await repos.session.completeSession(squatOnly.id);
    await repos.pr.recomputeForSession(squatOnly.id);
    const weaker = await sessionWith(repos, 60, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(weaker.id);
    const pressBefore = await repos.pr.listByExercise(repos.press.id);
    const squatBefore = await repos.pr.listByExercise(repos.squat.id);

    await repos.session.deleteSession(weaker.id);

    expect(await repos.pr.listByExercise(repos.press.id)).toEqual(pressBefore);
    expect(await repos.pr.listByExercise(repos.squat.id)).toEqual(squatBefore);
    repos.sqlite.close();
  });

  it('deletes an open session too', async () => {
    const repos = await withRepos();
    const open = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);

    expect(await repos.session.deleteSession(open.id)).toEqual({ deleted: true });
    expect(await repos.session.listOpenSessions(5)).toEqual([]);
    repos.sqlite.close();
  });

  it('reports an unknown id without changing anything', async () => {
    const repos = await withRepos();
    const kept = await sessionWith(repos, 0, repos.press.id, [[80, 8]]);
    await repos.session.completeSession(kept.id);
    await repos.pr.recomputeForSession(kept.id);
    const before = await repos.pr.listByExercise(repos.press.id);

    expect(await repos.session.deleteSession('se_missing')).toEqual({ deleted: false });

    expect((await repos.session.getById(kept.id))?.exercises[0]?.sets).toEqual(kept.sets);
    expect(await repos.pr.listByExercise(repos.press.id)).toEqual(before);
    repos.sqlite.close();
  });

  it('rolls everything back when the record rebuild fails', async () => {
    const repos = await withRepos();
    const light = await sessionWith(repos, 0, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(light.id);
    await repos.pr.recomputeForSession(light.id);
    const heavy = await sessionWith(repos, 60, repos.press.id, [[120, 3]]);
    await repos.session.completeSession(heavy.id);
    await repos.pr.recomputeForSession(heavy.id);
    const before = await repos.pr.listByExercise(repos.press.id);
    // Fault injection: any write to personal_records aborts mid-transaction.
    repos.sqlite.exec(`
      CREATE TRIGGER fail_pr_insert BEFORE INSERT ON personal_records BEGIN SELECT RAISE(ABORT, 'boom'); END;
      CREATE TRIGGER fail_pr_update BEFORE UPDATE ON personal_records BEGIN SELECT RAISE(ABORT, 'boom'); END;
    `);

    await expect(repos.session.deleteSession(heavy.id)).rejects.toThrow(/boom/);

    expect((await repos.session.getById(heavy.id))?.exercises[0]?.sets).toEqual(heavy.sets);
    expect(await repos.pr.listByExercise(repos.press.id)).toEqual(before);
    repos.sqlite.close();
  });

  it('leaves the database byte-identical for an unknown id', async () => {
    const repos = await withRepos();
    await sessionWith(repos, 0, repos.press.id, [[100, 5]]);
    const before = repos.sqlite.serialize();

    expect(await repos.session.deleteSession('se_missing')).toEqual({ deleted: false });

    expect(repos.sqlite.serialize().equals(before)).toBe(true);
    repos.sqlite.close();
  });

  it('rebuilds a tied record from the surviving equal set, dated when it was lifted', async () => {
    const repos = await withRepos();
    const a = await sessionWith(repos, 0, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(a.id);
    await repos.pr.recomputeForSession(a.id);
    const b = await sessionWith(repos, 60, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(b.id);
    await repos.pr.recomputeForSession(b.id);

    jest.setSystemTime(T0 + 999 * MINUTE);
    await repos.session.deleteSession(a.id);

    const records = await repos.pr.listByExercise(repos.press.id);
    expect(records).toHaveLength(3);
    for (const record of records) {
      expect(record).toMatchObject({ setId: b.sets[0]?.id, achievedAt: b.sets[0]?.completedAt });
    }
    repos.sqlite.close();
  });

  it('drops the records when only warmups remain', async () => {
    const repos = await withRepos();
    const warmup = await repos.session.startSession();
    const warmupExercise = await repos.session.addExerciseToSession(warmup.id, repos.press.id);
    await repos.session.logSet({
      sessionExerciseId: warmupExercise.id,
      weightKg: 40,
      reps: 10,
      isWarmup: true,
    });
    await repos.session.completeSession(warmup.id);
    const working = await sessionWith(repos, 60, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(working.id);
    await repos.pr.recomputeForSession(working.id);

    await repos.session.deleteSession(working.id);

    expect(await repos.pr.listByExercise(repos.press.id)).toEqual([]);
    repos.sqlite.close();
  });

  it('rolls back when deleting the sets fails', async () => {
    const repos = await withRepos();
    const doomed = await sessionWith(repos, 0, repos.press.id, [[100, 5]]);
    repos.sqlite.exec(
      `CREATE TRIGGER fail_set_delete BEFORE DELETE ON sets BEGIN SELECT RAISE(ABORT, 'boom'); END;`,
    );
    const before = repos.sqlite.serialize();

    await expect(repos.session.deleteSession(doomed.id)).rejects.toThrow(/boom/);

    expect(repos.sqlite.inTransaction).toBe(false);
    expect(repos.sqlite.serialize().equals(before)).toBe(true);
    repos.sqlite.close();
  });

  it('never points a record at a set of a session that is still open', async () => {
    const repos = await withRepos();
    const a = await sessionWith(repos, 0, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(a.id);
    await repos.pr.recomputeForSession(a.id);
    const b = await sessionWith(repos, 60, repos.press.id, [[110, 5]]);
    await repos.session.completeSession(b.id);
    await repos.pr.recomputeForSession(b.id);
    await sessionWith(repos, 120, repos.press.id, [[150, 5]]);

    await repos.session.deleteSession(b.id);

    expect(byKind(await repos.pr.listByExercise(repos.press.id)).max_weight).toMatchObject({
      value: 100,
      setId: a.sets[0]?.id,
    });
    repos.sqlite.close();
  });

  it('ignores a heavier set of another open session when a session is finished', async () => {
    const repos = await withRepos();
    await sessionWith(repos, 0, repos.press.id, [[150, 5]]);
    const finished = await sessionWith(repos, 60, repos.press.id, [[100, 5]]);
    await repos.session.completeSession(finished.id);

    await repos.pr.recomputeForSession(finished.id);

    expect(byKind(await repos.pr.listByExercise(repos.press.id)).max_weight).toMatchObject({
      value: 100,
      setId: finished.sets[0]?.id,
    });
    repos.sqlite.close();
  });
});
