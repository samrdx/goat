import { sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * The database handle repositories receive.
 *
 * Two drivers satisfy it: `expo-sqlite` on the device and `better-sqlite3` in
 * Jest, where a native SQLite module cannot load. Both run the same schema and
 * the same SQL, so a repository tested here is the repository that ships.
 */
export type Database = BaseSQLiteDatabase<'sync' | 'async', unknown, typeof schema>;

/** Runs `work` with sole use of the connection, handing it the handle to use. */
export type ExclusiveRunner = <T>(work: (tx: Database) => Promise<T>) => Promise<T>;

const exclusiveRunners = new WeakMap<Database, ExclusiveRunner>();

/**
 * Gives a database a way to run a transaction without other queries slipping
 * into it. Only the web client needs one: its queries share one connection
 * through an async queue. Without a runner, `runExclusive` uses the handle as
 * is, which is what the device and Jest have always done.
 */
export function setExclusiveRunner(db: Database, runner: ExclusiveRunner): void {
  exclusiveRunners.set(db, runner);
}

export function runExclusive<T>(db: Database, work: (tx: Database) => Promise<T>): Promise<T> {
  const runner = exclusiveRunners.get(db);
  return runner ? runner(work) : work(db);
}

/** Statements applied to a brand-new database, in order. Additive only. */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS exercises (
     id TEXT PRIMARY KEY NOT NULL,
     name TEXT NOT NULL,
     primary_muscle TEXT NOT NULL,
     equipment TEXT NOT NULL,
     is_custom INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     kind TEXT NOT NULL DEFAULT 'strength'
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS exercises_name_unique ON exercises (name)`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id TEXT PRIMARY KEY NOT NULL,
     name TEXT,
     started_at TEXT NOT NULL,
     finished_at TEXT,
     notes TEXT,
     routine_id TEXT,
     target_overrides TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS session_exercises (
     id TEXT PRIMARY KEY NOT NULL,
     session_id TEXT NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
     exercise_id TEXT NOT NULL REFERENCES exercises (id) ON DELETE RESTRICT,
     position INTEGER NOT NULL,
     notes TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS session_exercises_session_idx ON session_exercises (session_id)`,
  `CREATE TABLE IF NOT EXISTS sets (
     id TEXT PRIMARY KEY NOT NULL,
     session_exercise_id TEXT NOT NULL REFERENCES session_exercises (id) ON DELETE CASCADE,
     set_number INTEGER NOT NULL,
     weight_kg REAL NOT NULL,
     reps INTEGER NOT NULL,
     rir INTEGER,
     is_warmup INTEGER NOT NULL DEFAULT 0,
     completed_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS sets_session_exercise_idx ON sets (session_exercise_id)`,
  `CREATE INDEX IF NOT EXISTS sets_completed_at_idx ON sets (completed_at)`,
  `CREATE TABLE IF NOT EXISTS personal_records (
     id TEXT PRIMARY KEY NOT NULL,
     exercise_id TEXT NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
     kind TEXT NOT NULL,
     value REAL NOT NULL,
     set_id TEXT NOT NULL REFERENCES sets (id) ON DELETE CASCADE,
     achieved_at TEXT NOT NULL
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS personal_records_exercise_kind_unique
     ON personal_records (exercise_id, kind)`,
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY NOT NULL,
     value TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS saved_routines (
     id TEXT PRIMARY KEY NOT NULL,
     name TEXT NOT NULL,
     subtitle TEXT NOT NULL,
     level TEXT NOT NULL,
     goal TEXT NOT NULL,
     equipment TEXT NOT NULL,
     exercise_names TEXT NOT NULL,
     created_at TEXT NOT NULL,
     targets TEXT,
     timed_blocks TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS body_weights (
     id TEXT PRIMARY KEY NOT NULL,
     day TEXT NOT NULL,
     weight_kg REAL NOT NULL,
     recorded_at TEXT NOT NULL
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS body_weights_day_unique ON body_weights (day)`,
  `CREATE TABLE IF NOT EXISTS timed_sets (
     id TEXT PRIMARY KEY NOT NULL,
     session_exercise_id TEXT NOT NULL REFERENCES session_exercises (id) ON DELETE CASCADE,
     set_number INTEGER NOT NULL,
     duration_seconds INTEGER NOT NULL,
     rounds INTEGER,
     block_name TEXT,
     completed_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS timed_sets_session_exercise_idx ON timed_sets (session_exercise_id)`,
  `CREATE TABLE IF NOT EXISTS weekly_plan (
     weekday INTEGER PRIMARY KEY NOT NULL,
     routine_id TEXT NOT NULL
   )`,
];

/**
 * Additive column migrations for databases created before the column existed.
 * New bases get the columns from the `CREATE TABLE` statements above; these
 * heal old ones. SQLite answers a repeated `ADD COLUMN` with "duplicate
 * column name", which is the idempotent success path, not a failure: the guard
 * is try/catch instead of a `PRAGMA table_info` check because the web proxy
 * does not reliably return rows for pragmas.
 */
export const COLUMN_MIGRATIONS: readonly string[] = [
  'ALTER TABLE sessions ADD COLUMN name TEXT',
  'ALTER TABLE sessions ADD COLUMN routine_id TEXT',
  'ALTER TABLE sessions ADD COLUMN target_overrides TEXT',
  'ALTER TABLE saved_routines ADD COLUMN targets TEXT',
  'ALTER TABLE saved_routines ADD COLUMN timed_blocks TEXT',
  "ALTER TABLE exercises ADD COLUMN kind TEXT NOT NULL DEFAULT 'strength'",
];

/** Runs every migration. Safe to call on every launch: all statements are idempotent. */
export async function migrate(db: Database): Promise<void> {
  for (const statement of MIGRATIONS) {
    await db.run(sql.raw(statement));
  }
  for (const ddl of COLUMN_MIGRATIONS) {
    try {
      await db.run(sql.raw(ddl));
    } catch (error) {
      // Drizzle wraps driver errors, so the SQLite message lives in the cause
      // chain, not in the top-level message.
      const messages: string[] = [];
      let current: unknown = error;
      for (let depth = 0; current && depth < 5; depth += 1) {
        messages.push(String(current));
        current = (current as { cause?: unknown }).cause;
      }
      if (!messages.some((message) => /duplicate column name/i.test(message))) {
        throw error;
      }
    }
  }
}
