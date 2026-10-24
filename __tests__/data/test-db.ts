import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { migrate } from '@/data/db';
import * as schema from '@/data/schema';

/**
 * Real SQLite in memory, real schema, real SQL.
 *
 * `expo-sqlite` is a native module that cannot load under Jest, so the contract
 * suites run on better-sqlite3 with the identical statements. If a repository
 * passes here, it is the code that ships.
 */
export async function createTestDatabase() {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  await migrate(db);
  return { db, sqlite };
}
