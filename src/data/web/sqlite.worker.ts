/**
 * The SQLite engine for the web build, running in a dedicated worker.
 *
 * Why a worker: the database lives in the Origin Private File System through
 * wa-sqlite's AccessHandlePoolVFS, and that VFS reads and writes with
 * `FileSystemSyncAccessHandle`, which browsers only expose inside dedicated
 * workers. The main thread never touches SQLite; it talks to this file through
 * `worker-engine.ts`, one request and one answer per statement.
 *
 * Why not WAL: WAL needs shared memory between connections, which OPFS does
 * not offer, so the journal stays at SQLite's default. Foreign keys are on,
 * exactly as on the device.
 *
 * The pool holds exclusive handles, so a second tab of the app cannot open the
 * same database while the first one is alive; it fails loudly instead.
 */
// Must run before wa-sqlite loads: see import-meta-shim.ts.
import './import-meta-shim';

import * as SQLite from 'wa-sqlite';
import SQLiteESMFactory from 'wa-sqlite/dist/wa-sqlite.mjs';
import wasmUrl from 'wa-sqlite/dist/wa-sqlite.wasm';
import { AccessHandlePoolVFS } from 'wa-sqlite/src/examples/AccessHandlePoolVFS.js';

import type { EngineResult, SqlValue } from './proxy';
import type { WorkerRequest, WorkerResponse } from './worker-engine';

const DIRECTORY = '/goat';
const DATABASE_NAME = 'goat.db';

async function open() {
  const module = await SQLiteESMFactory({ locateFile: () => wasmUrl });
  const sqlite3 = SQLite.Factory(module);
  const vfs = new AccessHandlePoolVFS(DIRECTORY);
  await vfs.isReady;
  // SAFETY: wa-sqlite's own declarations disagree on `xRead` (`VFS.Base` vs
  // `SQLiteVFS`); at runtime this VFS is exactly what `vfs_register` expects.
  sqlite3.vfs_register(vfs as unknown as Parameters<typeof sqlite3.vfs_register>[0], true);
  const db = await sqlite3.open_v2(DATABASE_NAME);
  await sqlite3.exec(db, 'PRAGMA foreign_keys = ON;');
  return { sqlite3, db };
}

const connection = open();

async function execute(sql: string, params: readonly SqlValue[]): Promise<EngineResult> {
  const { sqlite3, db } = await connection;
  let columns: string[] = [];
  const rows: SqlValue[][] = [];

  for await (const statement of sqlite3.statements(db, sql)) {
    if (params.length > 0) {
      sqlite3.bind_collection(statement, params as SqlValue[]);
    }
    columns = sqlite3.column_names(statement);
    while ((await sqlite3.step(statement)) === SQLite.SQLITE_ROW) {
      rows.push(sqlite3.row(statement) as SqlValue[]);
    }
  }

  if (columns.length > 0) {
    return { columns, rows, changes: 0, last_insert_rowid: 0 };
  }
  // wa-sqlite 1.0 exposes `changes` but not `last_insert_rowid`, so it is read with SQL.
  const changes = sqlite3.changes(db);
  let lastInsertRowid: number | bigint = 0;
  await sqlite3.exec(db, 'SELECT last_insert_rowid()', (row) => {
    lastInsertRowid = (row[0] as number | bigint | null) ?? 0;
  });
  return { columns, rows, changes, last_insert_rowid: lastInsertRowid };
}

// One statement at a time, in arrival order. This orders statements only; it
// cannot keep a transaction whole, because every request looks alike here.
// That is done on the main thread by `transaction-queue.ts`.
let queue: Promise<unknown> = Promise.resolve();

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const { id, sql, params } = event.data;
  queue = queue.then(async () => {
    let response: WorkerResponse;
    try {
      response = { id, ok: true, result: await execute(sql, params) };
    } catch (error) {
      response = { id, ok: false, message: error instanceof Error ? error.message : String(error) };
    }
    self.postMessage(response);
  });
});
