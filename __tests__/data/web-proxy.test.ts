import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/sqlite-proxy';

import { type Database as GoatDatabase, migrate } from '@/data/db';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import * as schema from '@/data/schema';
import { seedExercises } from '@/data/seed/exercises';
import {
  createProxyCallback,
  type EngineResult,
  type SqlEngine,
  type SqlValue,
} from '@/data/web/proxy';
import { createWorkerEngine, type WorkerLike } from '@/data/web/worker-engine';

/** An engine that answers every statement with a fixed result and records what it got. */
function fakeEngine(result: Partial<EngineResult> = {}) {
  const calls: { sql: string; params: readonly unknown[] }[] = [];
  const engine: SqlEngine = {
    async execute(sql, params) {
      calls.push({ sql, params });
      return { columns: [], rows: [], changes: 0, last_insert_rowid: 0, ...result };
    },
  };
  return { engine, calls };
}

/** The real SQLite under Jest, answering the way the wa-sqlite worker does: rows as arrays. */
function betterSqliteEngine(): SqlEngine {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  return {
    async execute(sql, params) {
      const statement = sqlite.prepare(sql);
      if (statement.reader) {
        const rows = statement.raw().all(...params) as SqlValue[][];
        return {
          columns: statement.columns().map((column) => column.name),
          rows,
          changes: 0,
          last_insert_rowid: 0,
        };
      }
      const info = statement.run(...params);
      return {
        columns: [],
        rows: [],
        changes: info.changes,
        last_insert_rowid: info.lastInsertRowid,
      };
    },
  };
}

describe('createProxyCallback', () => {
  it('returns rows as arrays in column order, even when the engine hands back objects', async () => {
    const { engine } = fakeEngine({
      columns: ['id', 'reps'],
      rows: [{ reps: 5, id: 'a' }, ['b', 8]],
    });

    const result = await createProxyCallback(engine)('SELECT id, reps FROM sets', [], 'all');

    expect(result.rows).toEqual([
      ['a', 5],
      ['b', 8],
    ]);
  });

  it('returns the first row alone for get, and undefined when there is none', async () => {
    const one = fakeEngine({ columns: ['id'], rows: [['a'], ['b']] });
    const none = fakeEngine({ columns: ['id'], rows: [] });

    expect((await createProxyCallback(one.engine)('SELECT id FROM sets', [], 'get')).rows).toEqual([
      'a',
    ]);
    expect(
      (await createProxyCallback(none.engine)('SELECT id FROM sets', [], 'get')).rows,
    ).toBeUndefined();
  });

  it('reports changes and lastInsertRowid in camelCase for run, as numbers', async () => {
    const { engine } = fakeEngine({ changes: 2, last_insert_rowid: BigInt(41) });

    const result = await createProxyCallback(engine)('DELETE FROM sets', [], 'run');

    expect(result).toEqual({ rows: [], changes: 2, lastInsertRowid: 41 });
  });

  it('binds booleans as 0/1, dates as ISO text and undefined as null', async () => {
    const { engine, calls } = fakeEngine();
    const at = new Date('2026-11-12T10:00:00.000Z');

    await createProxyCallback(engine)(
      'INSERT INTO t VALUES (?, ?, ?, ?, ?)',
      [true, false, at, undefined, 7.5],
      'run',
    );

    expect(calls[0]?.params).toEqual([1, 0, '2026-11-12T10:00:00.000Z', null, 7.5]);
  });

  it('turns safe bigint cells into numbers and keeps unsafe ones exact', async () => {
    const { engine } = fakeEngine({
      columns: ['n', 'big'],
      rows: [[BigInt(7), BigInt('9007199254740993')]],
    });

    const result = await createProxyCallback(engine)('SELECT n, big FROM t', [], 'values');

    expect(result.rows).toEqual([[7, BigInt('9007199254740993')]]);
  });

  it('lets an engine error reach the caller with its own message', async () => {
    const engine: SqlEngine = {
      execute: () => Promise.reject(new Error('cannot rollback - no transaction is active')),
    };

    await expect(createProxyCallback(engine)('ROLLBACK', [], 'run')).rejects.toThrow(
      'cannot rollback - no transaction is active',
    );
  });
});

describe('the web database runs the same migrations, seed and repositories', () => {
  it('migrates, seeds once, and round-trips a set with its warm-up flag', async () => {
    const db = drizzle(createProxyCallback(betterSqliteEngine()), {
      schema,
    }) as unknown as GoatDatabase;

    await migrate(db);
    const firstSeed = await seedExercises(db);
    await migrate(db);
    const secondSeed = await seedExercises(db);

    expect(firstSeed).toBeGreaterThan(0);
    expect(secondSeed).toBe(0);

    const [press] = await db.select().from(schema.exercises).limit(1);
    if (!press) throw new Error('seed produced no exercises');
    const session = createSessionRepository(db);
    const started = await session.startSession();
    const sessionExercise = await session.addExerciseToSession(started.id, press.id);
    await session.logSet({
      sessionExerciseId: sessionExercise.id,
      weightKg: 60,
      reps: 8,
      isWarmup: true,
    });

    const stored = await session.getById(started.id);

    expect(stored?.exercises[0]?.sets[0]).toMatchObject({ weightKg: 60, reps: 8, isWarmup: true });
    expect(press.isCustom).toBe(false);
  });
});

describe('createWorkerEngine', () => {
  function fakeWorker() {
    let listener: ((event: { data: unknown }) => void) | null = null;
    const posted: { id: number; sql: string; params: unknown[] }[] = [];
    const worker: WorkerLike = {
      postMessage: (message) => posted.push(message as (typeof posted)[number]),
      addEventListener: (_type, handler) => {
        listener = handler;
      },
    };
    const reply = (data: unknown) => listener?.({ data });
    return { worker, posted, reply };
  }

  it('matches each reply to its request by id', async () => {
    const { worker, posted, reply } = fakeWorker();
    const engine = createWorkerEngine(worker);

    const first = engine.execute('SELECT 1', []);
    const second = engine.execute('SELECT 2', [3]);
    const result = { columns: ['x'], rows: [[2]], changes: 0, last_insert_rowid: 0 };
    reply({ id: posted[1]?.id, ok: true, result });
    reply({ id: posted[0]?.id, ok: false, message: 'no such table: nope' });

    await expect(second).resolves.toEqual(result);
    await expect(first).rejects.toThrow('no such table: nope');
    expect(posted.map((message) => message.sql)).toEqual(['SELECT 1', 'SELECT 2']);
  });
});
