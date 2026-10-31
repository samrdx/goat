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

/** Statements applied to a brand-new database, in order. Additive only. */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS exercises (
     id TEXT PRIMARY KEY NOT NULL,
     name TEXT NOT NULL,
     primary_muscle TEXT NOT NULL,
     equipment TEXT NOT NULL,
     is_custom INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS exercises_name_unique ON exercises (name)`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id TEXT PRIMARY KEY NOT NULL,
     started_at TEXT NOT NULL,
     finished_at TEXT,
     notes TEXT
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
     created_at TEXT NOT NULL
   )`,
];

/** Runs every migration. Safe to call on every launch: all statements are idempotent. */
export async function migrate(db: Database): Promise<void> {
  for (const statement of MIGRATIONS) {
    await db.run(sql.raw(statement));
  }
}
