import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/sqlite-proxy';

import { type Database as GoatDatabase, migrate, setExclusiveRunner } from '@/data/db';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import * as schema from '@/data/schema';
import { seedExercises } from '@/data/seed/exercises';
import { createProxyCallback, type SqlEngine, type SqlValue } from '@/data/web/proxy';
import { createTransactionQueue } from '@/data/web/transaction-queue';

/** Records every statement in the order the connection runs it. */
function recordingEngine() {
  const ran: string[] = [];
  const engine: SqlEngine = {
    async execute(sql) {
      ran.push(sql);
      return { columns: [], rows: [], changes: 0, last_insert_rowid: 0 };
    },
  };
  return { engine, ran };
}

/** Real SQLite, so a rollback really discards what the transaction wrote. */
function sqliteEngine() {
  const sqlite = new Database(':memory:');
  sqlite.exec('CREATE TABLE marks (name TEXT NOT NULL)');
  const engine: SqlEngine = {
    async execute(sql, params) {
      const statement = sqlite.prepare(sql);
      if (statement.reader) {
        return {
          columns: statement.columns().map((column) => column.name),
          rows: statement.raw().all(...params) as SqlValue[][],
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
  const names = () =>
    (sqlite.prepare('SELECT name FROM marks ORDER BY rowid').all() as { name: string }[]).map(
      (row) => row.name,
    );
  return { engine, names, sqlite };
}

describe('createTransactionQueue', () => {
  it('holds a statement sent during a transaction until the transaction commits', async () => {
    const { engine, ran } = recordingEngine();
    const queue = createTransactionQueue(engine);
    let foreign: Promise<unknown> = Promise.resolve();

    await queue.exclusive(async (tx) => {
      await tx.execute('BEGIN', []);
      foreign = queue.shared.execute('INSERT foreign', []);
      await tx.execute('INSERT body 1', []);
      await tx.execute('INSERT body 2', []);
      await tx.execute('COMMIT', []);
    });
    await foreign;

    expect(ran).toEqual(['BEGIN', 'INSERT body 1', 'INSERT body 2', 'COMMIT', 'INSERT foreign']);
  });

  it('keeps a statement sent during a transaction out of that transaction when it rolls back', async () => {
    const { engine, names, sqlite } = sqliteEngine();
    const queue = createTransactionQueue(engine);
    let foreign: Promise<unknown> = Promise.resolve();

    const transaction = queue.exclusive(async (tx) => {
      await tx.execute('BEGIN', []);
      await tx.execute("INSERT INTO marks VALUES ('body')", []);
      foreign = queue.shared.execute("INSERT INTO marks VALUES ('foreign')", []);
      await tx.execute('ROLLBACK', []);
      throw new Error('work failed');
    });

    await expect(transaction).rejects.toThrow('work failed');
    await foreign;

    // Without the queue the foreign insert ran inside the transaction and the
    // rollback discarded it; now it waits and lands after the rollback.
    expect(names()).toEqual(['foreign']);
    expect(sqlite.inTransaction).toBe(false);
    sqlite.close();
  });

  it('keeps a set logged during a failing deleteSession, wired the way client.web.ts wires it', async () => {
    const { engine: inner, sqlite } = sqliteEngine();
    sqlite.pragma('foreign_keys = ON');
    // Fires once, the moment the connection runs BEGIN, so the write is
    // guaranteed to arrive while the transaction is open.
    let onBegin: (() => void) | null = null;
    const engine: SqlEngine = {
      async execute(sql, params) {
        const result = await inner.execute(sql, params);
        if (sql === 'BEGIN' && onBegin) {
          onBegin();
          onBegin = null;
        }
        return result;
      },
    };
    const queue = createTransactionQueue(engine);
    const over = (target: SqlEngine) =>
      drizzle(createProxyCallback(target), { schema }) as unknown as GoatDatabase;
    const db = over(queue.shared);
    setExclusiveRunner(db, (work) => queue.exclusive((owned) => work(over(owned))));
    await migrate(db);
    await seedExercises(db);
    const [press] = await db.select().from(schema.exercises).limit(1);
    if (!press) throw new Error('seed produced no exercises');
    const session = createSessionRepository(db);
    const doomed = await session.startSession();
    await session.addExerciseToSession(doomed.id, press.id);
    const kept = await session.startSession();
    const keptExercise = await session.addExerciseToSession(kept.id, press.id);
    sqlite.exec(
      `CREATE TRIGGER fail_delete BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'delete failed'); END;`,
    );

    let logging: Promise<unknown> = Promise.resolve();
    onBegin = () => {
      logging = session.logSet({ sessionExerciseId: keptExercise.id, weightKg: 80, reps: 5 });
    };
    const deleting = session.deleteSession(doomed.id);

    await expect(deleting).rejects.toMatchObject({
      cause: expect.objectContaining({ message: 'delete failed' }),
    });
    await logging;

    expect((await session.getById(kept.id))?.exercises[0]?.sets).toHaveLength(1);
    expect(await session.getById(doomed.id)).not.toBeNull();
    expect(sqlite.inTransaction).toBe(false);
    sqlite.close();
  });

  it('runs one transaction at a time', async () => {
    const { engine, ran } = recordingEngine();
    const queue = createTransactionQueue(engine);

    await Promise.all(
      ['a', 'b'].map((name) =>
        queue.exclusive(async (tx) => {
          await tx.execute(`BEGIN ${name}`, []);
          await tx.execute(`COMMIT ${name}`, []);
        }),
      ),
    );

    expect(ran).toEqual(['BEGIN a', 'COMMIT a', 'BEGIN b', 'COMMIT b']);
  });

  it('keeps waiters in arrival order and a queued transaction whole', async () => {
    const { engine, ran } = recordingEngine();
    const queue = createTransactionQueue(engine);
    const pending: Promise<unknown>[] = [];

    await queue.exclusive(async (tx) => {
      await tx.execute('BEGIN 1', []);
      pending.push(queue.shared.execute('S1', []));
      pending.push(
        queue.exclusive(async (second) => {
          await second.execute('BEGIN 2', []);
          await new Promise((resolve) => setTimeout(resolve, 5));
          await second.execute('COMMIT 2', []);
        }),
      );
      pending.push(queue.shared.execute('S2', []));
      await tx.execute('COMMIT 1', []);
    });
    await Promise.all(pending);

    expect(ran).toEqual(['BEGIN 1', 'COMMIT 1', 'S1', 'BEGIN 2', 'COMMIT 2', 'S2']);
  });

  it('releases the connection when the body throws or the engine fails', async () => {
    const ran: string[] = [];
    const queue = createTransactionQueue({
      async execute(sql) {
        ran.push(sql);
        if (sql === 'FAIL') throw new Error('engine fail');
        return { columns: [], rows: [], changes: 0, last_insert_rowid: 0 };
      },
    });

    await expect(
      queue.exclusive(() => {
        throw new Error('sync');
      }),
    ).rejects.toThrow('sync');
    await expect(
      queue.exclusive(async (tx) => {
        await tx.execute('FAIL', []);
      }),
    ).rejects.toThrow('engine fail');
    await queue.shared.execute('AFTER', []);

    expect(ran).toEqual(['FAIL', 'AFTER']);
  });
});
