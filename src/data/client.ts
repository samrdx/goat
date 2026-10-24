import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import type { Database } from '@/data/db';
import { migrate } from '@/data/db';
import * as schema from '@/data/schema';
import { seedExercises } from '@/data/seed/exercises';

const DATABASE_NAME = 'goat.db';

let sqlite: SQLiteDatabase | null = null;
let database: Database | null = null;

/**
 * Opens the on-device database once and applies migrations plus the seed.
 *
 * Both steps are idempotent, so this is safe on every launch and never
 * duplicates the catalogue or an applied migration.
 */
export function getDatabase(): { db: Database; sqlite: SQLiteDatabase } {
  if (!database || !sqlite) {
    const handle = openDatabaseSync(DATABASE_NAME);
    handle.execSync('PRAGMA journal_mode = WAL;');
    handle.execSync('PRAGMA foreign_keys = ON;');
    sqlite = handle;
    database = drizzle(handle, { schema }) as unknown as Database;
  }
  return { db: database, sqlite };
}

export async function initializeDatabase(): Promise<{ exercises: number }> {
  const { db } = getDatabase();
  await migrate(db);
  await seedExercises(db);
  return { exercises: 0 };
}
